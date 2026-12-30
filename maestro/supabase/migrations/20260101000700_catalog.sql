-- Catálogo base. Coordenadas: centroides aproximados. Precios: referenciales, en CLP.
insert into regions (id, name, sort) values
  (15,'Arica y Parinacota',1),(1,'Tarapacá',2),(2,'Antofagasta',3),(3,'Atacama',4),(4,'Coquimbo',5),(5,'Valparaíso',6),
  (13,'Metropolitana de Santiago',7),(6,'O''Higgins',8),(7,'Maule',9),(16,'Ñuble',10),(8,'Biobío',11),(9,'La Araucanía',12),
  (14,'Los Ríos',13),(10,'Los Lagos',14),(11,'Aysén',15),(12,'Magallanes',16);

insert into communes (region_id, name, lat, lng) values
  (13,'Santiago',-33.4489,-70.6693),(13,'Providencia',-33.4314,-70.6093),(13,'Ñuñoa',-33.4569,-70.5975),
  (13,'Las Condes',-33.4080,-70.5670),(13,'Maipú',-33.5110,-70.7580),(13,'Puente Alto',-33.6117,-70.5758),
  (13,'La Florida',-33.5227,-70.5983),(13,'Vitacura',-33.3800,-70.5730),(13,'Lo Barnechea',-33.3500,-70.5180),
  (13,'La Reina',-33.4430,-70.5340),(13,'Peñalolén',-33.4860,-70.5380),(13,'Macul',-33.4850,-70.5990),
  (13,'San Joaquín',-33.4960,-70.6280),(13,'San Miguel',-33.4970,-70.6510),(13,'La Cisterna',-33.5300,-70.6640),
  (13,'San Bernardo',-33.5922,-70.6996),(13,'El Bosque',-33.5670,-70.6750),(13,'La Granja',-33.5420,-70.6250),
  (13,'La Pintana',-33.5830,-70.6340),(13,'San Ramón',-33.5420,-70.6420),(13,'Lo Espejo',-33.5200,-70.6900),
  (13,'Pedro Aguirre Cerda',-33.4920,-70.6750),(13,'Estación Central',-33.4590,-70.6990),(13,'Cerrillos',-33.5000,-70.7100),
  (13,'Quinta Normal',-33.4400,-70.7000),(13,'Lo Prado',-33.4440,-70.7250),(13,'Pudahuel',-33.4400,-70.7650),
  (13,'Cerro Navia',-33.4220,-70.7350),(13,'Renca',-33.4060,-70.7280),(13,'Independencia',-33.4130,-70.6650),
  (13,'Recoleta',-33.4060,-70.6400),(13,'Conchalí',-33.3820,-70.6750),(13,'Huechuraba',-33.3680,-70.6340),
  (13,'Quilicura',-33.3570,-70.7290),(13,'Colina',-33.2020,-70.6740),(13,'Lampa',-33.2860,-70.8750),
  (13,'Buin',-33.7320,-70.7420),(13,'Paine',-33.8080,-70.7410),(13,'Peñaflor',-33.6060,-70.8760),
  (13,'Talagante',-33.6640,-70.9270),(13,'Padre Hurtado',-33.5670,-70.8140),(13,'Melipilla',-33.6890,-71.2150),
  (13,'Pirque',-33.6380,-70.5740),(13,'San José de Maipo',-33.6410,-70.3530),
  (5,'Viña del Mar',-33.0245,-71.5518),(5,'Valparaíso',-33.0472,-71.6127),(5,'Concón',-32.9230,-71.5180),
  (5,'Quilpué',-33.0470,-71.4420),(5,'Villa Alemana',-33.0440,-71.3730),(5,'Quillota',-32.8830,-71.2490),
  (5,'San Antonio',-33.5930,-71.6070),(5,'Los Andes',-32.8340,-70.5980),(5,'San Felipe',-32.7500,-70.7250),
  (8,'Concepción',-36.8270,-73.0498),(8,'Talcahuano',-36.7249,-73.1168),(8,'San Pedro de la Paz',-36.8400,-73.1000),
  (8,'Chiguayante',-36.9250,-73.0280),(8,'Hualpén',-36.7830,-73.0900),(8,'Coronel',-37.0170,-73.1430),(8,'Los Ángeles',-37.4690,-72.3540),
  (15,'Arica',-18.4783,-70.3126),(1,'Iquique',-20.2133,-70.1503),(1,'Alto Hospicio',-20.2680,-70.1050),
  (2,'Antofagasta',-23.6509,-70.3975),(2,'Calama',-22.4560,-68.9290),(3,'Copiapó',-27.3668,-70.3323),(3,'Vallenar',-28.5760,-70.7590),
  (4,'La Serena',-29.9027,-71.2519),(4,'Coquimbo',-29.9533,-71.3436),(4,'Ovalle',-30.6010,-71.1990),
  (6,'Rancagua',-34.1701,-70.7407),(6,'Machalí',-34.1810,-70.6490),(6,'San Fernando',-34.5840,-70.9890),
  (7,'Talca',-35.4264,-71.6554),(7,'Curicó',-34.9850,-71.2390),(7,'Linares',-35.8460,-71.5930),
  (16,'Chillán',-36.6066,-72.1034),(16,'San Carlos',-36.4240,-71.9580),
  (9,'Temuco',-38.7359,-72.5904),(9,'Padre Las Casas',-38.7660,-72.5930),(9,'Villarrica',-39.2850,-72.2270),
  (14,'Valdivia',-39.8142,-73.2459),(14,'La Unión',-40.2930,-73.0820),
  (10,'Puerto Montt',-41.4693,-72.9424),(10,'Puerto Varas',-41.3190,-72.9850),(10,'Osorno',-40.5740,-73.1330),(10,'Castro',-42.4800,-73.7620),
  (11,'Coyhaique',-45.5712,-72.0685),(11,'Aysén',-45.4030,-72.6920),(12,'Punta Arenas',-53.1638,-70.9171),(12,'Natales',-51.7270,-72.5060);

-- Alcances en términos generales: administración debe validarlos contra la normativa SEC vigente.
insert into credential_types (code, family, name, issuer, scope, sort) values
  ('sec_elec_a','sec_electricidad','Instalador eléctrico SEC Clase A','SEC','Instalaciones eléctricas de alta y baja tensión, sin límite de potencia.',1),
  ('sec_elec_b','sec_electricidad','Instalador eléctrico SEC Clase B','SEC','Instalaciones de baja tensión, hasta el límite de potencia fijado para la clase.',2),
  ('sec_elec_c','sec_electricidad','Instalador eléctrico SEC Clase C','SEC','Instalaciones de baja tensión de potencia intermedia, según el límite fijado para la clase.',3),
  ('sec_elec_d','sec_electricidad','Instalador eléctrico SEC Clase D','SEC','Instalaciones de baja tensión de menor potencia, principalmente domiciliarias.',4),
  ('sec_gas_1','sec_gas','Instalador de gas SEC Clase 1','SEC','Instalaciones de gas tipos 1, 2 y 3.',5),
  ('sec_gas_2','sec_gas','Instalador de gas SEC Clase 2','SEC','Instalaciones de gas tipos 2 y 3.',6),
  ('sec_gas_3','sec_gas','Instalador de gas SEC Clase 3','SEC','Instalaciones de gas tipo 3.',7),
  ('general','general','Certificación o título del oficio','Otra institución','Acredita formación en el oficio. No habilita para trabajos regulados por la SEC.',8);

insert into categories (slug, name, icon, description, keywords, special_requirements, sort) values
  ('gasfiteria','Gasfitería','pipe-wrench','Agua, desagües, sanitarios y calefont','gasfiter plomero fontanero agua cañeria fuga llave','Los trabajos en artefactos o redes de gas exigen licencia SEC de gas.',1),
  ('electricidad','Electricidad','lightning-bolt','Enchufes, circuitos, luminarias y tableros','electricista luz corriente electrico','Exige licencia SEC de instalador eléctrico vigente.',2),
  ('carpinteria','Carpintería','hand-saw','Muebles, puertas, ventanas y terminaciones','carpintero madera mueblista mueble',null,3),
  ('construccion','Construcción y remodelación','home-city','Ampliaciones, baños, cocinas y tabiques','maestro constructor albañil obra ampliacion remodelar','Algunas obras requieren permiso municipal de edificación.',4),
  ('pintura','Pintura','format-paint','Interiores, exteriores y fachadas','pintor pintar muro habitacion pieza',null,5),
  ('cerrajeria','Cerrajería','key-variant','Chapas, aperturas y cerraduras','cerrajero llave chapa cerradura puerta abrir',null,6),
  ('climatizacion','Climatización','air-conditioner','Aire acondicionado y calefacción','aire acondicionado calefaccion split clima frio calor','La conexión eléctrica dedicada debe realizarla un instalador SEC.',7),
  ('refrigeracion','Refrigeración','snowflake','Cámaras de frío y equipos comerciales','tecnico refrigeracion camara frio vitrina',null,8),
  ('linea-blanca','Línea blanca','washing-machine','Lavadoras, refrigeradores, hornos y secadoras','lavadora refrigerador horno secadora tecnico electrodomestico',null,9),
  ('instalacion-electrodomesticos','Instalación de electrodomésticos','television','Televisores, campanas, encimeras y más','instalar televisor tv soporte campana lavavajillas','La conexión de artefactos a gas exige licencia SEC de gas.',10),
  ('jardineria','Jardinería','flower','Pasto, poda, riego y paisajismo','jardinero pasto podar arbol riego jardin',null,11),
  ('limpieza','Limpieza','broom','Hogar, alfombras, vidrios y post obra','aseo limpiar alfombra sillon vidrios',null,12),
  ('mantencion','Mantención del hogar','hammer-wrench','Arreglos menores y mantención general','maestro chasquilla arreglos manitas colgar repisa',null,13),
  ('techos','Techos y canaletas','home-roof','Goteras, canaletas y cubiertas','techo gotera canaleta zinc techumbre lluvia','Trabajo en altura: solicita el equipamiento de seguridad.',14),
  ('soldadura','Soldadura','fire','Rejas, portones y estructuras','soldador reja porton metal fierro',null,15);

insert into subcategories (category_id, name)
select c.id, v.sub from (values
  ('gasfiteria','Agua y desagües'),('gasfiteria','Sanitarios'),('gasfiteria','Gas y calefont'),
  ('electricidad','Instalaciones'),('electricidad','Reparaciones'),('electricidad','Tableros y proyectos'),
  ('carpinteria','Muebles'),('carpinteria','Puertas y ventanas'),('construccion','Remodelación'),('construccion','Obra menor'),
  ('pintura','Interior'),('pintura','Exterior'),('cerrajeria','Aperturas'),('cerrajeria','Cerraduras'),
  ('climatizacion','Aire acondicionado'),('climatizacion','Calefacción'),('refrigeracion','Equipos comerciales'),
  ('linea-blanca','Lavado y secado'),('linea-blanca','Cocina y frío'),('instalacion-electrodomesticos','Imagen y cocina'),
  ('jardineria','Mantención'),('jardineria','Riego y diseño'),('limpieza','Hogar'),('limpieza','Especializada'),
  ('mantencion','Arreglos'),('techos','Techumbre'),('techos','Canaletas'),('soldadura','Estructuras')
) v(slug, sub) join categories c on c.slug = v.slug;

insert into services (subcategory_id, name, keywords, ref_price_min, ref_price_max, is_popular)
select sc.id, v.name, v.kw, v.lo, v.hi, v.pop from (values
  ('gasfiteria','Agua y desagües','Reparación de filtraciones','fuga gotera agua llave',25000,90000,true),
  ('gasfiteria','Agua y desagües','Destape de cañerías','tapado alcantarillado desague',30000,120000,true),
  ('gasfiteria','Sanitarios','Instalación de lavamanos','lavaplatos griferia',35000,90000,false),
  ('gasfiteria','Sanitarios','Instalación de WC','inodoro baño estanque',40000,110000,false),
  ('gasfiteria','Gas y calefont','Reparación de calefont','calefon gas agua caliente',35000,120000,true),
  ('electricidad','Instalaciones','Instalación de enchufes','toma corriente',20000,70000,true),
  ('electricidad','Instalaciones','Instalación de luminarias','lampara foco luz led',20000,80000,true),
  ('electricidad','Reparaciones','Reparación de circuitos','corte cortocircuito automatico salta',35000,150000,false),
  ('electricidad','Reparaciones','Revisión eléctrica','diagnostico inspeccion',30000,90000,false),
  ('electricidad','Tableros y proyectos','Instalación de tableros','tablero automatico diferencial',90000,350000,false),
  ('electricidad','Tableros y proyectos','Instalación trifásica o comercial','trifasico local empresa',250000,2500000,false),
  ('carpinteria','Muebles','Muebles a medida','closet cocina repisa',150000,1500000,false),
  ('carpinteria','Muebles','Armado de muebles','armar mueble retail',20000,80000,true),
  ('carpinteria','Puertas y ventanas','Instalación de puertas','puerta marco bisagra',40000,130000,false),
  ('construccion','Remodelación','Remodelación de baño','baño ceramica',900000,4500000,false),
  ('construccion','Remodelación','Remodelación de cocina','cocina cubierta',1200000,7000000,false),
  ('construccion','Obra menor','Instalación de cerámica o porcelanato','piso ceramica porcelanato',12000,28000,false),
  ('construccion','Obra menor','Tabiques y cielos','volcanita tabique cielo',18000,45000,false),
  ('pintura','Interior','Pintura de habitación','pintar pieza dormitorio',60000,220000,true),
  ('pintura','Interior','Pintura de departamento completo','depto departamento casa',300000,1200000,false),
  ('pintura','Exterior','Pintura de fachada','exterior fachada',350000,2500000,false),
  ('cerrajeria','Aperturas','Apertura de puertas','quede afuera emergencia',25000,80000,true),
  ('cerrajeria','Cerraduras','Cambio de cerradura','chapa cilindro',30000,120000,false),
  ('cerrajeria','Cerraduras','Instalación de cerradura digital','smart inteligente',45000,130000,false),
  ('climatizacion','Aire acondicionado','Instalación de aire acondicionado','split inverter',120000,280000,true),
  ('climatizacion','Aire acondicionado','Mantención de aire acondicionado','limpieza carga gas split',35000,80000,false),
  ('climatizacion','Calefacción','Mantención de estufas a pellet','estufa pellet',45000,90000,false),
  ('refrigeracion','Equipos comerciales','Reparación de cámaras de frío','camara frio',80000,600000,false),
  ('refrigeracion','Equipos comerciales','Reparación de vitrinas refrigeradas','vitrina negocio',60000,350000,false),
  ('linea-blanca','Lavado y secado','Reparación de lavadoras','lavadora no centrifuga',30000,120000,true),
  ('linea-blanca','Lavado y secado','Reparación de secadoras','secadora',30000,110000,false),
  ('linea-blanca','Cocina y frío','Reparación de refrigeradores','refrigerador no enfria freezer',35000,160000,true),
  ('linea-blanca','Cocina y frío','Reparación de hornos','horno electrico microondas',30000,110000,false),
  ('instalacion-electrodomesticos','Imagen y cocina','Instalación de televisor en muro','tv tele soporte rack',25000,60000,true),
  ('instalacion-electrodomesticos','Imagen y cocina','Instalación de campana','campana extractor',35000,90000,false),
  ('instalacion-electrodomesticos','Imagen y cocina','Instalación de cocina o encimera a gas','encimera cocina gas',40000,110000,false),
  ('jardineria','Mantención','Corte de pasto','pasto cesped',15000,60000,true),
  ('jardineria','Mantención','Poda de árboles y arbustos','podar arbol ligustrina',30000,250000,false),
  ('jardineria','Riego y diseño','Instalación de riego automático','riego aspersor goteo',150000,900000,false),
  ('limpieza','Hogar','Limpieza general del hogar','aseo casa departamento',25000,90000,true),
  ('limpieza','Especializada','Limpieza de alfombras y tapices','alfombra sillon tapiz',30000,140000,false),
  ('limpieza','Especializada','Limpieza post obra','obra construccion',90000,400000,false),
  ('mantencion','Arreglos','Arreglos menores','colgar cuadro repisa cortina',20000,90000,true),
  ('mantencion','Arreglos','Instalación de cortinas y repisas','roller cortina repisa',20000,80000,false),
  ('techos','Techumbre','Reparación de goteras','gotera filtracion techo',50000,350000,false),
  ('techos','Techumbre','Cambio de cubierta','zinc teja plancha',500000,6000000,false),
  ('techos','Canaletas','Limpieza e instalación de canaletas','canaleta bajada',45000,300000,false),
  ('soldadura','Estructuras','Fabricación de rejas y protecciones','reja proteccion ventana',120000,900000,false),
  ('soldadura','Estructuras','Reparación de portones','porton automatico riel',45000,350000,false)
) v(slug, sub, name, kw, lo, hi, pop)
join categories c on c.slug = v.slug join subcategories sc on sc.category_id = c.id and sc.name = v.sub;

insert into service_credential_requirements
select s.id, t.code from services s join subcategories sc on sc.id = s.subcategory_id join categories c on c.id = sc.category_id
join credential_types t on t.family = 'sec_electricidad'
where c.slug = 'electricidad' and (s.name <> 'Instalación trifásica o comercial' or t.code in ('sec_elec_a', 'sec_elec_b'));
insert into service_credential_requirements
select s.id, t.code from services s join credential_types t on t.family = 'sec_gas'
where s.name in ('Reparación de calefont', 'Instalación de cocina o encimera a gas');

insert into plans (code, name, monthly_price, commission_rate, benefits, is_active) values
  ('premium', 'MAESTRO Premium', 14990, 0.07, 'Comisión reducida, estadísticas avanzadas y perfil destacado.', false);
