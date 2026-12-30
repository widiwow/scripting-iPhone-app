import { beforeAll, describe, expect, it } from 'vitest';
import { actor, commune, fails, ok, publishedPro, service, serviceId, type Actor } from './helpers';

let client: Actor;
const search = (args: object) => ok(client.db.rpc('search_professionals', { p_limit: 50, ...args })) as Promise<any[]>;
beforeAll(async () => { client = await actor('client'); });

describe('búsqueda en lenguaje natural', () => {
  it.each([
    ['necesito un gasfíter', 'gasfiteria'], ['Instalar una lámpara', 'electricidad'], ['Reparar una lavadora', 'linea-blanca'],
    ['Pintar una habitación', 'pintura'], ['electrisista', 'electricidad'], ['goteras en el techo', 'techos'], ['poner aire acondicionado', 'climatizacion'],
  ])('«%s» → %s', async (q, slug) => {
    const hits = await ok(client.db.rpc('match_services', { p_query: q })) as { service_id: number; score: number }[];
    const top = hits.sort((a, b) => b.score - a.score)[0]!;
    const s = await ok(service.from('services').select('name, subcategories(categories(slug))').eq('id', top.service_id).single()) as any;
    expect(s.subcategories.categories.slug).toBe(slug);
  });
  it('también encuentra por nombre y no inventa resultados', async () => {
    expect((await search({ p_query: 'Rodrigo Muñoz' })).map((r) => r.display_name)).toContain('Rodrigo Muñoz');
    expect(await search({ p_query: 'xyzzyqwv' })).toHaveLength(0);
  });
});

describe('filtros y orden', () => {
  it('aplica precio, calificación, identidad, certificación, trabajos y disponibilidad', async () => {
    const all = await search({});
    expect(all.length).toBeGreaterThan(5);
    for (const r of await search({ p_price_min: 20000, p_price_max: 30000 })) { expect(r.price_from).toBeGreaterThanOrEqual(20000); expect(r.price_from).toBeLessThanOrEqual(30000); }
    for (const r of await search({ p_min_rating: 4.5 })) expect(Number(r.rating_avg)).toBeGreaterThanOrEqual(4.5);
    for (const r of await search({ p_identity: true })) expect(r.identity_verified).toBe(true);
    const cert = await search({ p_certified: true });
    expect(cert.length).toBeGreaterThan(0); expect(cert.every((r) => r.certification_verified)).toBe(true);
    for (const r of await search({ p_min_jobs: 5 })) expect(r.completed_jobs).toBeGreaterThanOrEqual(5);
    expect((await search({ p_weekday: 6 })).length).toBeLessThan(all.length);
  });
  it('filtra por región y distancia, y ordena', async () => {
    const [nunoa, santiago] = await Promise.all([commune('Ñuñoa'), commune('Santiago')]);
    expect((await search({ p_region: 8 })).map((r) => r.commune)).toEqual(expect.arrayContaining(['Concepción']));
    const near = await search({ p_commune: nunoa, p_max_km: 8, p_sort: 'distance' });
    const km = near.map((r) => Number(r.distance_km));
    expect(km.length).toBeGreaterThan(0); expect(Math.max(...km)).toBeLessThanOrEqual(8); expect(km).toEqual([...km].sort((a, b) => a - b));
    // Sin distancia máxima se respeta la cobertura declarada: nadie de Viña atiende Santiago.
    expect((await search({ p_commune: santiago })).map((r) => r.commune)).not.toContain('Viña del Mar');
    const price = (await search({ p_sort: 'price' })).map((r) => r.price_from);
    expect(price).toEqual([...price].sort((a, b) => a - b));
  });
  it('pagina sin repetir', async () => {
    const [a, b] = [await search({ p_limit: 3 }), await search({ p_limit: 3, p_offset: 3 })];
    expect(new Set([...a, ...b].map((r) => r.id)).size).toBe(6);
  });
});

it('un servicio regulado exige credencial SEC vigente para ofrecerse', async () => {
  const [pro, admin] = await Promise.all([publishedPro(), actor('admin')]);
  const row = { professional_id: pro.id, service_id: await serviceId('Instalación de enchufes'), price_from: 30000 };
  await fails(pro.db.from('professional_services').insert(row), /credencial SEC/);
  const { data: cert } = await service.from('professional_certifications').insert({ professional_id: pro.id, credential_code: 'sec_elec_d', title: 'SEC D', issuer: 'SEC', identifier: '123456', document_path: 'x' }).select().single();
  await fails(pro.db.from('professional_services').insert(row), /credencial SEC/); // pendiente no basta
  await ok(admin.db.rpc('admin_review_certification', { p_id: cert.id, p_approve: true }));
  await ok(pro.db.from('professional_services').insert(row).select());
  await fails(pro.db.from('professional_services').insert({ ...row, service_id: await serviceId('Instalación trifásica o comercial') }), /credencial SEC/); // clase D no alcanza
  expect((await search({ p_service: row.service_id })).map((r) => r.id)).toContain(pro.id);
  await service.from('professional_certifications').update({ expires_on: '2020-01-01' }).eq('id', cert.id);
  expect((await search({ p_service: row.service_id })).map((r) => r.id)).not.toContain(pro.id); // vencida → deja de aparecer
});
