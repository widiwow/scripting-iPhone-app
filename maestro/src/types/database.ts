
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admin_audit_logs": {
                  Row: {
                    "action": string,"admin_id": string,"created_at": string,"details": NonNullable<Json>,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id": string,"created_at"?: string,"details"?: NonNullable<Json>,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string,"created_at"?: string,"details"?: NonNullable<Json>,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_audit_logs_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"availability": {
                  Row: {
                    "end_time": string,"professional_id": string,"start_time": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "end_time": string,"professional_id": string,"start_time": string,"weekday": number
                  }
                  Update: {
                    "end_time"?: string,"professional_id"?: string,"start_time"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "availability_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"booking_events": {
                  Row: {
                    "actor_id": string | null,"actor_kind": string,"booking_id": string,"created_at": string,"from_status": Database["public"]['Enums']["booking_status"] | null,"id": number,"note": string | null,"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"actor_kind": string,"booking_id": string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["booking_status"] | null,"id"?: never,"note"?: string | null,"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  Update: {
                    "actor_id"?: string | null,"actor_kind"?: string,"booking_id"?: string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["booking_status"] | null,"id"?: never,"note"?: string | null,"to_status"?: Database["public"]['Enums']["booking_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_transitions": {
                  Row: {
                    "actor_kind": string,"from_status": Database["public"]['Enums']["booking_status"],"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_kind": string,"from_status": Database["public"]['Enums']["booking_status"],"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  Update: {
                    "actor_kind"?: string,"from_status"?: Database["public"]['Enums']["booking_status"],"to_status"?: Database["public"]['Enums']["booking_status"]
                  }
                  Relationships: [
                    
                  ]
                },"bookings": {
                  Row: {
                    "client_id": string,"client_name": string,"code": string,"commission": number,"commission_fixed": number,"commission_rate": number,"completed_at": string | null,"created_at": string,"id": string,"professional_id": string,"professional_name": string,"professional_net": number,"quotation_id": string,"request_id": string,"scheduled_date": string,"service_name": string,"status": Database["public"]['Enums']["booking_status"],"terms": NonNullable<Json>,"total": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"client_name": string,"code"?: string,"commission": number,"commission_fixed": number,"commission_rate": number,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"professional_id": string,"professional_name": string,"professional_net": number,"quotation_id": string,"request_id": string,"scheduled_date": string,"service_name": string,"status"?: Database["public"]['Enums']["booking_status"],"terms": NonNullable<Json>,"total": number,"updated_at"?: string
                  }
                  Update: {
                    "client_id"?: string,"client_name"?: string,"code"?: string,"commission"?: number,"commission_fixed"?: number,"commission_rate"?: number,"completed_at"?: string | null,"created_at"?: string,"id"?: string,"professional_id"?: string,"professional_name"?: string,"professional_net"?: number,"quotation_id"?: string,"request_id"?: string,"scheduled_date"?: string,"service_name"?: string,"status"?: Database["public"]['Enums']["booking_status"],"terms"?: NonNullable<Json>,"total"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "bookings_quotation_id_fkey"
      columns: ["quotation_id"]
isOneToOne: true
      referencedRelation: "quotations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "description": string,"icon": string,"id": number,"is_active": boolean,"keywords": string,"name": string,"slug": string,"sort": number,"special_requirements": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"icon": string,"id"?: never,"is_active"?: boolean,"keywords"?: string,"name": string,"slug": string,"sort"?: number,"special_requirements"?: string | null
                  }
                  Update: {
                    "description"?: string,"icon"?: string,"id"?: never,"is_active"?: boolean,"keywords"?: string,"name"?: string,"slug"?: string,"sort"?: number,"special_requirements"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"client_profiles": {
                  Row: {
                    "default_address": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "default_address"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "default_address"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"communes": {
                  Row: {
                    "id": number,"lat": number,"lng": number,"name": string,"region_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"lat": number,"lng": number,"name": string,"region_id": number
                  }
                  Update: {
                    "id"?: never,"lat"?: number,"lng"?: number,"name"?: string,"region_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "communes_region_id_fkey"
      columns: ["region_id"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "booking_id": string | null,"client_id": string,"client_name": string,"created_at": string,"id": string,"last_message": string | null,"last_message_at": string,"professional_id": string,"professional_name": string,"subject": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: string | null,"client_id": string,"client_name": string,"created_at"?: string,"id"?: string,"last_message"?: string | null,"last_message_at"?: string,"professional_id": string,"professional_name": string,"subject"?: string | null
                  }
                  Update: {
                    "booking_id"?: string | null,"client_id"?: string,"client_name"?: string,"created_at"?: string,"id"?: string,"last_message"?: string | null,"last_message_at"?: string,"professional_id"?: string,"professional_name"?: string,"subject"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"credential_types": {
                  Row: {
                    "code": string,"family": Database["public"]['Enums']["credential_family"],"issuer": string,"name": string,"scope": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"family": Database["public"]['Enums']["credential_family"],"issuer": string,"name": string,"scope": string,"sort"?: number
                  }
                  Update: {
                    "code"?: string,"family"?: Database["public"]['Enums']["credential_family"],"issuer"?: string,"name"?: string,"scope"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"dispute_photos": {
                  Row: {
                    "dispute_id": string,"id": string,"path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dispute_id": string,"id"?: string,"path": string
                  }
                  Update: {
                    "dispute_id"?: string,"id"?: string,"path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dispute_photos_dispute_id_fkey"
      columns: ["dispute_id"]
isOneToOne: false
      referencedRelation: "disputes"
      referencedColumns: ["id"]
    }
                  ]
                },"disputes": {
                  Row: {
                    "booking_id": string,"created_at": string,"description": string,"id": string,"opened_by": string,"reason": string,"refund_amount": number | null,"resolution": Database["public"]['Enums']["dispute_resolution"] | null,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["dispute_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": string,"created_at"?: string,"description": string,"id"?: string,"opened_by": string,"reason": string,"refund_amount"?: number | null,"resolution"?: Database["public"]['Enums']["dispute_resolution"] | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["dispute_status"]
                  }
                  Update: {
                    "booking_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"opened_by"?: string,"reason"?: string,"refund_amount"?: number | null,"resolution"?: Database["public"]['Enums']["dispute_resolution"] | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["dispute_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "disputes_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "disputes_opened_by_fkey"
      columns: ["opened_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "disputes_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"professional_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"professional_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"professional_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "favorites_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"identity_verifications": {
                  Row: {
                    "back_path": string,"created_at": string,"front_path": string,"id": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"rut": string,"selfie_path": string,"status": Database["public"]['Enums']["review_state"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "back_path": string,"created_at"?: string,"front_path": string,"id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rut": string,"selfie_path": string,"status"?: Database["public"]['Enums']["review_state"],"user_id": string
                  }
                  Update: {
                    "back_path"?: string,"created_at"?: string,"front_path"?: string,"id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rut"?: string,"selfie_path"?: string,"status"?: Database["public"]['Enums']["review_state"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "identity_verifications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "identity_verifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"conversation_id": string,"created_at": string,"id": string,"image_path": string | null,"read_at": string | null,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"conversation_id": string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"read_at"?: string | null,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"read_at"?: string | null,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"link": string | null,"pushed_at": string | null,"read_at": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"link"?: string | null,"pushed_at"?: string | null,"read_at"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"link"?: string | null,"pushed_at"?: string | null,"read_at"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_events": {
                  Row: {
                    "created_at": string,"id": number,"outcome": string,"payload": NonNullable<Json>,"payment_id": string,"provider": Database["public"]['Enums']["payment_provider"],"provider_event_id": string,"reported_amount": number | null,"reported_status": Database["public"]['Enums']["payment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"outcome": string,"payload"?: NonNullable<Json>,"payment_id": string,"provider": Database["public"]['Enums']["payment_provider"],"provider_event_id": string,"reported_amount"?: number | null,"reported_status": Database["public"]['Enums']["payment_status"]
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"outcome"?: string,"payload"?: NonNullable<Json>,"payment_id"?: string,"provider"?: Database["public"]['Enums']["payment_provider"],"provider_event_id"?: string,"reported_amount"?: number | null,"reported_status"?: Database["public"]['Enums']["payment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_events_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"approved_at": string | null,"booking_id": string,"checkout_url": string | null,"created_at": string,"currency": string,"external_id": string | null,"id": string,"idempotency_key": string,"payer_id": string,"provider": Database["public"]['Enums']["payment_provider"],"refunded_amount": number,"status": Database["public"]['Enums']["payment_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"approved_at"?: string | null,"booking_id": string,"checkout_url"?: string | null,"created_at"?: string,"currency"?: string,"external_id"?: string | null,"id"?: string,"idempotency_key": string,"payer_id": string,"provider": Database["public"]['Enums']["payment_provider"],"refunded_amount"?: number,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"approved_at"?: string | null,"booking_id"?: string,"checkout_url"?: string | null,"created_at"?: string,"currency"?: string,"external_id"?: string | null,"id"?: string,"idempotency_key"?: string,"payer_id"?: string,"provider"?: Database["public"]['Enums']["payment_provider"],"refunded_amount"?: number,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_payer_id_fkey"
      columns: ["payer_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"payouts": {
                  Row: {
                    "booking_id": string,"claimed_at": string | null,"commission": number,"completed_at": string | null,"created_at": string,"external_ref": string | null,"gross": number,"id": string,"last_error": string | null,"net": number,"payment_id": string,"professional_id": string,"provider": Database["public"]['Enums']["payment_provider"],"status": Database["public"]['Enums']["settlement_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": string,"claimed_at"?: string | null,"commission": number,"completed_at"?: string | null,"created_at"?: string,"external_ref"?: string | null,"gross": number,"id"?: string,"last_error"?: string | null,"net": number,"payment_id": string,"professional_id": string,"provider": Database["public"]['Enums']["payment_provider"],"status"?: Database["public"]['Enums']["settlement_status"]
                  }
                  Update: {
                    "booking_id"?: string,"claimed_at"?: string | null,"commission"?: number,"completed_at"?: string | null,"created_at"?: string,"external_ref"?: string | null,"gross"?: number,"id"?: string,"last_error"?: string | null,"net"?: number,"payment_id"?: string,"professional_id"?: string,"provider"?: Database["public"]['Enums']["payment_provider"],"status"?: Database["public"]['Enums']["settlement_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "payouts_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payouts_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payouts_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "benefits": string,"code": string,"commission_rate": number | null,"is_active": boolean,"monthly_price": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "benefits": string,"code": string,"commission_rate"?: number | null,"is_active"?: boolean,"monthly_price": number,"name": string
                  }
                  Update: {
                    "benefits"?: string,"code"?: string,"commission_rate"?: number | null,"is_active"?: boolean,"monthly_price"?: number,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"platform_settings": {
                  Row: {
                    "commission_fixed": number,"commission_rate": number,"id": boolean,"payment_provider": Database["public"]['Enums']["payment_provider"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commission_fixed"?: number,"commission_rate"?: number,"id"?: boolean,"payment_provider"?: Database["public"]['Enums']["payment_provider"],"updated_at"?: string
                  }
                  Update: {
                    "commission_fixed"?: number,"commission_rate"?: number,"id"?: boolean,"payment_provider"?: Database["public"]['Enums']["payment_provider"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"portfolios": {
                  Row: {
                    "created_at": string,"id": string,"image_path": string,"professional_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"image_path": string,"professional_id": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"image_path"?: string,"professional_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "portfolios_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"professional_certifications": {
                  Row: {
                    "created_at": string,"credential_code": string,"document_path": string,"expires_on": string | null,"id": string,"identifier": string,"issuer": string,"professional_id": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["review_state"],"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credential_code": string,"document_path": string,"expires_on"?: string | null,"id"?: string,"identifier": string,"issuer": string,"professional_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_state"],"title": string
                  }
                  Update: {
                    "created_at"?: string,"credential_code"?: string,"document_path"?: string,"expires_on"?: string | null,"id"?: string,"identifier"?: string,"issuer"?: string,"professional_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_state"],"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "professional_certifications_credential_code_fkey"
      columns: ["credential_code"]
isOneToOne: false
      referencedRelation: "credential_types"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "professional_certifications_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "professional_certifications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"professional_profiles": {
                  Row: {
                    "accepts_urgent": boolean,"avatar_path": string | null,"bio": string,"certification_verified": boolean,"commune_id": number | null,"completed_jobs": number,"coverage_radius_km": number,"created_at": string,"display_name": string,"headline": string,"identity_verified": boolean,"is_demo": boolean,"is_published": boolean,"is_suspended": boolean,"rating_avg": number,"rating_count": number,"response_rate": number | null,"updated_at": string,"user_id": string,"verification_level": number,"years_experience": number
                  }
                  ComputedFields: never
                  Insert: {
                    "accepts_urgent"?: boolean,"avatar_path"?: string | null,"bio"?: string,"certification_verified"?: boolean,"commune_id"?: number | null,"completed_jobs"?: number,"coverage_radius_km"?: number,"created_at"?: string,"display_name": string,"headline"?: string,"identity_verified"?: boolean,"is_demo"?: boolean,"is_published"?: boolean,"is_suspended"?: boolean,"rating_avg"?: number,"rating_count"?: number,"response_rate"?: number | null,"updated_at"?: string,"user_id": string,"verification_level"?: number,"years_experience"?: number
                  }
                  Update: {
                    "accepts_urgent"?: boolean,"avatar_path"?: string | null,"bio"?: string,"certification_verified"?: boolean,"commune_id"?: number | null,"completed_jobs"?: number,"coverage_radius_km"?: number,"created_at"?: string,"display_name"?: string,"headline"?: string,"identity_verified"?: boolean,"is_demo"?: boolean,"is_published"?: boolean,"is_suspended"?: boolean,"rating_avg"?: number,"rating_count"?: number,"response_rate"?: number | null,"updated_at"?: string,"user_id"?: string,"verification_level"?: number,"years_experience"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "professional_profiles_commune_id_fkey"
      columns: ["commune_id"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "professional_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"professional_services": {
                  Row: {
                    "created_at": string,"price_from": number,"professional_id": string,"service_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"price_from": number,"professional_id": string,"service_id": number
                  }
                  Update: {
                    "created_at"?: string,"price_from"?: number,"professional_id"?: string,"service_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "professional_services_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "professional_services_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"professional_subscriptions": {
                  Row: {
                    "ends_at": string,"plan_code": string,"professional_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_at": string,"plan_code": string,"professional_id": string
                  }
                  Update: {
                    "ends_at"?: string,"plan_code"?: string,"professional_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "professional_subscriptions_plan_code_fkey"
      columns: ["plan_code"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "professional_subscriptions_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: true
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"push_tokens": {
                  Row: {
                    "token": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "token": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "token"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"quotations": {
                  Row: {
                    "client_note": string | null,"conditions": string,"created_at": string,"description": string,"estimated_date": string,"estimated_hours": number,"extras": number,"id": string,"labor": number,"materials": number,"professional_id": string,"request_id": string,"status": Database["public"]['Enums']["quotation_status"],"total": number,"updated_at": string,"valid_until": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "client_note"?: string | null,"conditions"?: string,"created_at"?: string,"description": string,"estimated_date": string,"estimated_hours": number,"extras"?: number,"id"?: string,"labor": number,"materials"?: number,"professional_id": string,"request_id": string,"status"?: Database["public"]['Enums']["quotation_status"],"total"?: never,"updated_at"?: string,"valid_until": string,"version"?: number
                  }
                  Update: {
                    "client_note"?: string | null,"conditions"?: string,"created_at"?: string,"description"?: string,"estimated_date"?: string,"estimated_hours"?: number,"extras"?: number,"id"?: string,"labor"?: number,"materials"?: number,"professional_id"?: string,"request_id"?: string,"status"?: Database["public"]['Enums']["quotation_status"],"total"?: never,"updated_at"?: string,"valid_until"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotations_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "quotations_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limit_events": {
                  Row: {
                    "action": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rate_limit_events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"refunds": {
                  Row: {
                    "amount": number,"booking_id": string,"claimed_at": string | null,"completed_at": string | null,"created_at": string,"dispute_id": string | null,"external_ref": string | null,"id": string,"last_error": string | null,"payment_id": string,"provider": Database["public"]['Enums']["payment_provider"],"reason": string,"status": Database["public"]['Enums']["settlement_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_id": string,"claimed_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"dispute_id"?: string | null,"external_ref"?: string | null,"id"?: string,"last_error"?: string | null,"payment_id": string,"provider": Database["public"]['Enums']["payment_provider"],"reason": string,"status"?: Database["public"]['Enums']["settlement_status"]
                  }
                  Update: {
                    "amount"?: number,"booking_id"?: string,"claimed_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"dispute_id"?: string | null,"external_ref"?: string | null,"id"?: string,"last_error"?: string | null,"payment_id"?: string,"provider"?: Database["public"]['Enums']["payment_provider"],"reason"?: string,"status"?: Database["public"]['Enums']["settlement_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_dispute_id_fkey"
      columns: ["dispute_id"]
isOneToOne: false
      referencedRelation: "disputes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"regions": {
                  Row: {
                    "id": number,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": number,"name": string,"sort": number
                  }
                  Update: {
                    "id"?: number,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"request_addresses": {
                  Row: {
                    "address_line": string,"request_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line": string,"request_id": string
                  }
                  Update: {
                    "address_line"?: string,"request_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_addresses_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"request_photos": {
                  Row: {
                    "id": string,"path": string,"request_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"path": string,"request_id": string
                  }
                  Update: {
                    "id"?: string,"path"?: string,"request_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_photos_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"request_recipients": {
                  Row: {
                    "created_at": string,"professional_id": string,"request_id": string,"responded_at": string | null,"status": Database["public"]['Enums']["recipient_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"professional_id": string,"request_id": string,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["recipient_status"]
                  }
                  Update: {
                    "created_at"?: string,"professional_id"?: string,"request_id"?: string,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["recipient_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_recipients_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "request_recipients_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"review_reports": {
                  Row: {
                    "created_at": string,"reason": string,"reporter_id": string,"resolved_at": string | null,"review_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"reason": string,"reporter_id": string,"resolved_at"?: string | null,"review_id": string
                  }
                  Update: {
                    "created_at"?: string,"reason"?: string,"reporter_id"?: string,"resolved_at"?: string | null,"review_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_reports_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "booking_id": string,"client_id": string,"client_name": string,"comment": string,"communication": number,"created_at": string,"id": string,"overall": number,"professional_id": string,"punctuality": number,"quality": number,"value": number,"visibility": Database["public"]['Enums']["review_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": string,"client_id": string,"client_name": string,"comment"?: string,"communication": number,"created_at"?: string,"id"?: string,"overall"?: never,"professional_id": string,"punctuality": number,"quality": number,"value": number,"visibility"?: Database["public"]['Enums']["review_visibility"]
                  }
                  Update: {
                    "booking_id"?: string,"client_id"?: string,"client_name"?: string,"comment"?: string,"communication"?: number,"created_at"?: string,"id"?: string,"overall"?: never,"professional_id"?: string,"punctuality"?: number,"quality"?: number,"value"?: number,"visibility"?: Database["public"]['Enums']["review_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"service_areas": {
                  Row: {
                    "commune_id": number,"professional_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commune_id": number,"professional_id": string
                  }
                  Update: {
                    "commune_id"?: number,"professional_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_areas_commune_id_fkey"
      columns: ["commune_id"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_areas_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"service_credential_requirements": {
                  Row: {
                    "credential_code": string,"service_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "credential_code": string,"service_id": number
                  }
                  Update: {
                    "credential_code"?: string,"service_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_credential_requirements_credential_code_fkey"
      columns: ["credential_code"]
isOneToOne: false
      referencedRelation: "credential_types"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "service_credential_requirements_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"service_requests": {
                  Row: {
                    "client_id": string,"client_name": string,"code": string,"commune_id": number,"created_at": string,"description": string,"desired_date": string | null,"expires_at": string,"id": string,"service_id": number,"status": Database["public"]['Enums']["request_status"],"target_professional_id": string | null,"updated_at": string,"urgency": Database["public"]['Enums']["request_urgency"]
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"client_name": string,"code"?: string,"commune_id": number,"created_at"?: string,"description": string,"desired_date"?: string | null,"expires_at"?: string,"id"?: string,"service_id": number,"status"?: Database["public"]['Enums']["request_status"],"target_professional_id"?: string | null,"updated_at"?: string,"urgency"?: Database["public"]['Enums']["request_urgency"]
                  }
                  Update: {
                    "client_id"?: string,"client_name"?: string,"code"?: string,"commune_id"?: number,"created_at"?: string,"description"?: string,"desired_date"?: string | null,"expires_at"?: string,"id"?: string,"service_id"?: number,"status"?: Database["public"]['Enums']["request_status"],"target_professional_id"?: string | null,"updated_at"?: string,"urgency"?: Database["public"]['Enums']["request_urgency"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_requests_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_commune_id_fkey"
      columns: ["commune_id"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_target_professional_id_fkey"
      columns: ["target_professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"services": {
                  Row: {
                    "id": number,"is_active": boolean,"is_popular": boolean,"keywords": string,"name": string,"ref_price_max": number,"ref_price_min": number,"subcategory_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"is_active"?: boolean,"is_popular"?: boolean,"keywords"?: string,"name": string,"ref_price_max": number,"ref_price_min": number,"subcategory_id": number
                  }
                  Update: {
                    "id"?: never,"is_active"?: boolean,"is_popular"?: boolean,"keywords"?: string,"name"?: string,"ref_price_max"?: number,"ref_price_min"?: number,"subcategory_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_subcategory_id_fkey"
      columns: ["subcategory_id"]
isOneToOne: false
      referencedRelation: "subcategories"
      referencedColumns: ["id"]
    }
                  ]
                },"sponsored_placements": {
                  Row: {
                    "category_id": number | null,"ends_at": string,"id": string,"professional_id": string,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: number | null,"ends_at": string,"id"?: string,"professional_id": string,"starts_at": string
                  }
                  Update: {
                    "category_id"?: number | null,"ends_at"?: string,"id"?: string,"professional_id"?: string,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sponsored_placements_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sponsored_placements_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "professional_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"subcategories": {
                  Row: {
                    "category_id": number,"id": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": number,"id"?: never,"name": string
                  }
                  Update: {
                    "category_id"?: number,"id"?: never,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subcategories_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "avatar_path": string | null,"commune_id": number | null,"created_at": string,"email": string,"first_name": string,"id": string,"is_demo": boolean,"last_name": string,"phone": string | null,"phone_verified_at": string | null,"role": Database["public"]['Enums']["user_role"],"status": Database["public"]['Enums']["account_status"],"terms_accepted_at": string | null,"terms_version": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"commune_id"?: number | null,"created_at"?: string,"email": string,"first_name": string,"id": string,"is_demo"?: boolean,"last_name": string,"phone"?: string | null,"phone_verified_at"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"status"?: Database["public"]['Enums']["account_status"],"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"commune_id"?: number | null,"created_at"?: string,"email"?: string,"first_name"?: string,"id"?: string,"is_demo"?: boolean,"last_name"?: string,"phone"?: string | null,"phone_verified_at"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"status"?: Database["public"]['Enums']["account_status"],"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "users_commune_id_fkey"
      columns: ["commune_id"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_quotation":
{ Args: { "p_quotation": string }; Returns: string
                           },
"admin_moderate_review":
{ Args: { "p_reason": string,"p_review": string,"p_visibility": Database["public"]['Enums']["review_visibility"] }; Returns: undefined
                           },
"admin_resolve_dispute":
{ Args: { "p_dispute": string,"p_note": string,"p_refund"?: number,"p_resolution": Database["public"]['Enums']["dispute_resolution"] }; Returns: undefined
                           },
"admin_review_certification":
{ Args: { "p_approve": boolean,"p_expires"?: string,"p_id": string,"p_note"?: string }; Returns: undefined
                           },
"admin_review_identity":
{ Args: { "p_approve": boolean,"p_id": string,"p_note"?: string }; Returns: undefined
                           },
"admin_save_category":
{ Args: { "p_active": boolean,"p_description": string,"p_id": number,"p_name": string,"p_requirements": string }; Returns: undefined
                           },
"admin_set_user_status":
{ Args: { "p_reason": string,"p_status": Database["public"]['Enums']["account_status"],"p_user": string }; Returns: undefined
                           },
"admin_settle":
{ Args: { "p_action": string,"p_id": string,"p_kind": string,"p_reference"?: string }; Returns: undefined
                           },
"admin_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_update_settings":
{ Args: { "p_fixed": number,"p_provider": Database["public"]['Enums']["payment_provider"],"p_rate": number }; Returns: undefined
                           },
"advance_booking":
{ Args: { "p_action": string,"p_booking": string,"p_date"?: string,"p_note"?: string }; Returns: Database["public"]['Enums']["booking_status"]
                           },
"apply_payment_event":
{ Args: { "p_amount": number,"p_currency": string,"p_event_id": string,"p_external_id": string,"p_payload"?: Json,"p_payment": string,"p_provider": Database["public"]['Enums']["payment_provider"],"p_status": Database["public"]['Enums']["payment_status"] }; Returns: string
                           },
"can_see_address":
{ Args: { "p_request": string }; Returns: boolean
                           },
"cancel_request":
{ Args: { "p_request": string }; Returns: undefined
                           },
"claim_settlements":
{ Args: { "p_booking"?: string }; Returns: {
              "amount": number,"booking_id": string,"external_payment_id": string,"id": string,"kind": string,"payment_amount": number,"provider": Database["public"]['Enums']["payment_provider"]
            }[]
                           },
"commission_for":
{ Args: { "p_professional": string,"p_total": number }; Returns: Record<string, unknown>
                           },
"create_payment":
{ Args: { "p_booking": string,"p_idempotency_key": string }; Returns: {
              "amount": number,
"approved_at": string | null,
"booking_id": string,
"checkout_url": string | null,
"created_at": string,
"currency": string,
"external_id": string | null,
"id": string,
"idempotency_key": string,
"payer_id": string,
"provider": Database["public"]['Enums']["payment_provider"],
"refunded_amount": number,
"status": Database["public"]['Enums']["payment_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_review":
{ Args: { "p_booking": string,"p_comment": string,"p_communication": number,"p_punctuality": number,"p_quality": number,"p_value": number }; Returns: string
                           },
"create_service_request":
{ Args: { "p_address": string,"p_commune": number,"p_description": string,"p_desired_date"?: string,"p_photos"?: (string)[],"p_professional"?: string,"p_service": number,"p_urgency"?: Database["public"]['Enums']["request_urgency"] }; Returns: string
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"distance_km":
{ Args: { "lat1": number,"lat2": number,"lng1": number,"lng2": number }; Returns: number
                           },
"enforce_rate_limit":
{ Args: { "p_action": string,"p_max": number,"p_window": string }; Returns: undefined
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"finish_settlement":
{ Args: { "p_error"?: string,"p_id": string,"p_kind": string,"p_ref"?: string,"p_status": Database["public"]['Enums']["settlement_status"] }; Returns: string
                           },
"has_credential_for":
{ Args: { "p_professional": string,"p_service": number }; Returns: boolean
                           },
"in_booking":
{ Args: { "p_booking": string }; Returns: boolean
                           },
"in_conversation":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"is_active_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_request_recipient":
{ Args: { "p_request": string }; Returns: boolean
                           },
"mark_conversation_read":
{ Args: { "p_conversation": string }; Returns: undefined
                           },
"match_services":
{ Args: { "p_query": string }; Returns: {
              "score": number,"service_id": number
            }[]
                           },
"move_booking":
{ Args: { "p_booking": string,"p_kind": string,"p_note"?: string,"p_to": Database["public"]['Enums']["booking_status"] }; Returns: {
              "client_id": string,
"client_name": string,
"code": string,
"commission": number,
"commission_fixed": number,
"commission_rate": number,
"completed_at": string | null,
"created_at": string,
"id": string,
"professional_id": string,
"professional_name": string,
"professional_net": number,
"quotation_id": string,
"request_id": string,
"scheduled_date": string,
"service_name": string,
"status": Database["public"]['Enums']["booking_status"],
"terms": NonNullable<Json>,
"total": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "bookings"
        isOneToOne: true
        isSetofReturn: false
      } },
"norm":
{ Args: { "t": string }; Returns: string
                           },
"notify_admins":
{ Args: { "p_body": string,"p_link": string,"p_title": string,"p_type": string }; Returns: undefined
                           },
"notify_user":
{ Args: { "p_body": string,"p_link"?: string,"p_title": string,"p_type": string,"p_user": string }; Returns: undefined
                           },
"open_dispute":
{ Args: { "p_booking": string,"p_description": string,"p_photos"?: (string)[],"p_reason": string }; Returns: string
                           },
"owns_request":
{ Args: { "p_request": string }; Returns: boolean
                           },
"professional_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"professional_history":
{ Args: { "p_professional": string }; Returns: {
              "commune": string,"completed_at": string,"service_name": string
            }[]
                           },
"public_certifications":
{ Args: { "p_professional": string }; Returns: {
              "credential_name": string,"expires_on": string,"family": Database["public"]['Enums']["credential_family"],"identifier_hint": string,"issuer": string,"reviewed_at": string,"scope": string,"title": string
            }[]
                           },
"refresh_professional":
{ Args: { "p_id": string }; Returns: undefined
                           },
"reject_quotation":
{ Args: { "p_note"?: string,"p_quotation": string,"p_request_changes"?: boolean }; Returns: undefined
                           },
"remove_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           },
"report_review":
{ Args: { "p_reason": string,"p_review": string }; Returns: undefined
                           },
"require_user":
{ Args: { "p_role"?: Database["public"]['Enums']["user_role"] }; Returns: {
              "avatar_path": string | null,
"commune_id": number | null,
"created_at": string,
"email": string,
"first_name": string,
"id": string,
"is_demo": boolean,
"last_name": string,
"phone": string | null,
"phone_verified_at": string | null,
"role": Database["public"]['Enums']["user_role"],
"status": Database["public"]['Enums']["account_status"],
"terms_accepted_at": string | null,
"terms_version": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "users"
        isOneToOne: true
        isSetofReturn: false
      } },
"respond_request":
{ Args: { "p_action": string,"p_request": string }; Returns: undefined
                           },
"run_maintenance":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"save_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           },
"search_professionals":
{ Args: { "p_category"?: number,"p_certified"?: boolean,"p_commune"?: number,"p_identity"?: boolean,"p_limit"?: number,"p_max_km"?: number,"p_min_jobs"?: number,"p_min_rating"?: number,"p_offset"?: number,"p_price_max"?: number,"p_price_min"?: number,"p_query"?: string,"p_region"?: number,"p_service"?: number,"p_sort"?: string,"p_weekday"?: number }; Returns: {
              "avatar_path": string,"certification_verified": boolean,"commune": string,"completed_jobs": number,"display_name": string,"distance_km": number,"headline": string,"id": string,"identity_verified": boolean,"is_demo": boolean,"is_favorite": boolean,"is_sponsored": boolean,"lat": number,"lng": number,"main_category": string,"price_from": number,"rating_avg": number,"rating_count": number,"total_count": number,"verification_level": number,"years_experience": number
            }[]
                           },
"send_message":
{ Args: { "p_body": string,"p_conversation": string,"p_image"?: string }; Returns: string
                           },
"short_name":
{ Args: { "p_first": string,"p_last": string }; Returns: string
                           },
"start_conversation":
{ Args: { "p_professional": string }; Returns: string
                           },
"submit_certification":
{ Args: { "p_code": string,"p_document": string,"p_expires": string,"p_identifier": string,"p_issuer": string,"p_title": string }; Returns: string
                           },
"submit_identity":
{ Args: { "p_back": string,"p_front": string,"p_rut": string,"p_selfie": string }; Returns: string
                           },
"submit_quotation":
{ Args: { "p_conditions": string,"p_date": string,"p_description": string,"p_extras": number,"p_hours": number,"p_labor": number,"p_materials": number,"p_request": string,"p_valid_until": string }; Returns: string
                           },
"unread_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "conversation_id": string,"unread": number
            }[]
                           },
"valid_rut":
{ Args: { "p_rut": string }; Returns: boolean
                           },
"withdraw_quotation":
{ Args: { "p_quotation": string }; Returns: undefined
                           },
"write_audit":
{ Args: { "p_action": string,"p_details"?: Json,"p_entity": string,"p_entity_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "account_status": "active"|"suspended"|"deleted","booking_status": "payment_pending"|"payment_confirmed"|"scheduled"|"en_route"|"in_progress"|"work_finished"|"pending_approval"|"release_pending"|"released"|"disputed"|"refund_pending"|"refunded"|"cancelled","credential_family": "sec_electricidad"|"sec_gas"|"general","dispute_resolution": "full_refund"|"partial_refund"|"release","dispute_status": "open"|"resolved","payment_provider": "sandbox"|"mercadopago","payment_status": "created"|"pending"|"approved"|"rejected"|"cancelled"|"amount_mismatch"|"partially_refunded"|"refunded"|"charged_back","quotation_status": "sent"|"changes_requested"|"accepted"|"rejected"|"superseded"|"withdrawn"|"expired","recipient_status": "sent"|"viewed"|"quoted"|"declined","request_status": "sent"|"quoted"|"accepted"|"cancelled"|"expired","request_urgency": "flexible"|"this_week"|"urgent","review_state": "pending"|"approved"|"rejected"|"expired","review_visibility": "published"|"hidden","settlement_status": "pending"|"processing"|"completed"|"failed"|"manual_required","user_role": "client"|"professional"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "account_status": ["active", "suspended", "deleted"],"booking_status": ["payment_pending", "payment_confirmed", "scheduled", "en_route", "in_progress", "work_finished", "pending_approval", "release_pending", "released", "disputed", "refund_pending", "refunded", "cancelled"],"credential_family": ["sec_electricidad", "sec_gas", "general"],"dispute_resolution": ["full_refund", "partial_refund", "release"],"dispute_status": ["open", "resolved"],"payment_provider": ["sandbox", "mercadopago"],"payment_status": ["created", "pending", "approved", "rejected", "cancelled", "amount_mismatch", "partially_refunded", "refunded", "charged_back"],"quotation_status": ["sent", "changes_requested", "accepted", "rejected", "superseded", "withdrawn", "expired"],"recipient_status": ["sent", "viewed", "quoted", "declined"],"request_status": ["sent", "quoted", "accepted", "cancelled", "expired"],"request_urgency": ["flexible", "this_week", "urgent"],"review_state": ["pending", "approved", "rejected", "expired"],"review_visibility": ["published", "hidden"],"settlement_status": ["pending", "processing", "completed", "failed", "manual_required"],"user_role": ["client", "professional", "admin"]
          }
        }
} as const
