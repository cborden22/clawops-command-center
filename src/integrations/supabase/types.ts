export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      bulk_machines: {
        Row: {
          capacity: number | null
          fill_percent: number
          id: string
          last_restocked_at: string | null
          machine_type: string
          nayax_device_id: string | null
          position: number
          product_name: string | null
          tier_id: string
          user_id: string
          vend_price: number
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          fill_percent?: number
          id?: string
          last_restocked_at?: string | null
          machine_type?: string
          nayax_device_id?: string | null
          position?: number
          product_name?: string | null
          tier_id: string
          user_id: string
          vend_price?: number
        }
        Update: {
          capacity?: number | null
          fill_percent?: number
          id?: string
          last_restocked_at?: string | null
          machine_type?: string
          nayax_device_id?: string | null
          position?: number
          product_name?: string | null
          tier_id?: string
          user_id?: string
          vend_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "bulk_machines_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "bulk_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_racks: {
        Row: {
          created_at: string
          id: string
          location_id: string
          name: string
          notes: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location_id: string
          name?: string
          notes?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          location_id?: string
          name?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulk_racks_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_tiers: {
        Row: {
          id: string
          position: number
          rack_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          position?: number
          rack_id: string
          user_id: string
        }
        Update: {
          id?: string
          position?: number
          rack_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulk_tiers_rack_id_fkey"
            columns: ["rack_id"]
            isOneToOne: false
            referencedRelation: "bulk_racks"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_tasks: {
        Row: {
          completed: boolean | null
          created_at: string | null
          created_by_user_id: string | null
          description: string | null
          id: string
          task_date: string
          task_type: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          created_at?: string | null
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          task_date: string
          task_type?: string | null
          title: string
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string | null
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          task_date?: string
          task_type?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      collection_photos: {
        Row: {
          created_at: string
          id: string
          location_id: string | null
          machine_id: string | null
          route_run_id: string | null
          stop_index: number | null
          storage_path: string
          taken_by_user_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location_id?: string | null
          machine_id?: string | null
          route_run_id?: string | null
          stop_index?: number | null
          storage_path: string
          taken_by_user_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          location_id?: string | null
          machine_id?: string | null
          route_run_id?: string | null
          stop_index?: number | null
          storage_path?: string
          taken_by_user_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_photos_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_photos_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "location_machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_photos_route_run_id_fkey"
            columns: ["route_run_id"]
            isOneToOne: false
            referencedRelation: "route_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_summaries: {
        Row: {
          commission_amount: number | null
          commission_paid: boolean | null
          commission_paid_at: string | null
          commission_percentage: number | null
          created_at: string | null
          end_date: string
          id: string
          location_id: string
          machine_count: number | null
          notes: string | null
          start_date: string
          total_revenue: number | null
        }
        ComputedFields: never
        Insert: {
          commission_amount?: number | null
          commission_paid?: boolean | null
          commission_paid_at?: string | null
          commission_percentage?: number | null
          created_at?: string | null
          end_date: string
          id?: string
          location_id: string
          machine_count?: number | null
          notes?: string | null
          start_date: string
          total_revenue?: number | null
        }
        Update: {
          commission_amount?: number | null
          commission_paid?: boolean | null
          commission_paid_at?: string | null
          commission_percentage?: number | null
          created_at?: string | null
          end_date?: string
          id?: string
          location_id?: string
          machine_count?: number | null
          notes?: string | null
          start_date?: string
          total_revenue?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_summaries_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      complimentary_access: {
        Row: {
          created_at: string | null
          expires_at: string | null
          granted_by: string | null
          id: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      custom_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_machine_types: {
        Row: {
          created_at: string | null
          id: string
          label: string
          sort_order: number
          type_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          label: string
          sort_order?: number
          type_key: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          label?: string
          sort_order?: number
          type_key?: string
          user_id?: string
        }
        Relationships: []
      }
      expense_budgets: {
        Row: {
          category: string
          created_at: string
          id: string
          monthly_budget: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          monthly_budget?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          monthly_budget?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      inventory_balances: {
        Row: {
          created_at: string
          id: string
          inventory_item_id: string
          location_id: string
          notes: string | null
          quantity_on_hand: number
          reorder_point: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          inventory_item_id: string
          location_id: string
          notes?: string | null
          quantity_on_hand?: number
          reorder_point?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          inventory_item_id?: string
          location_id?: string
          notes?: string | null
          quantity_on_hand?: number
          reorder_point?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_balances_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_balances_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "inventory_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          active: boolean
          category: string | null
          created_by_user_id: string | null
          description: string | null
          id: string
          last_price: number | null
          last_updated: string | null
          location: string | null
          min_stock: number | null
          name: string
          notes: string | null
          package_quantity: number | null
          package_type: string | null
          price_per_item: number | null
          quantity: number | null
          sku: string | null
          subcategory: string | null
          supplier_name: string | null
          supplier_url: string | null
          user_id: string
          warehouse_id: string | null
          zone_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          last_price?: number | null
          last_updated?: string | null
          location?: string | null
          min_stock?: number | null
          name: string
          notes?: string | null
          package_quantity?: number | null
          package_type?: string | null
          price_per_item?: number | null
          quantity?: number | null
          sku?: string | null
          subcategory?: string | null
          supplier_name?: string | null
          supplier_url?: string | null
          user_id: string
          warehouse_id?: string | null
          zone_id?: string | null
        }
        Update: {
          active?: boolean
          category?: string | null
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          last_price?: number | null
          last_updated?: string | null
          location?: string | null
          min_stock?: number | null
          name?: string
          notes?: string | null
          package_quantity?: number | null
          package_type?: string | null
          price_per_item?: number | null
          quantity?: number | null
          sku?: string | null
          subcategory?: string | null
          supplier_name?: string | null
          supplier_url?: string | null
          user_id?: string
          warehouse_id?: string | null
          zone_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "warehouse_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_locations: {
        Row: {
          active: boolean
          address: string | null
          code: string | null
          created_at: string
          id: string
          location_name: string
          location_type: Database["public"]["Enums"]["inventory_location_type"]
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          code?: string | null
          created_at?: string
          id?: string
          location_name: string
          location_type?: Database["public"]["Enums"]["inventory_location_type"]
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          address?: string | null
          code?: string | null
          created_at?: string
          id?: string
          location_name?: string
          location_type?: Database["public"]["Enums"]["inventory_location_type"]
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lead_activities: {
        Row: {
          activity_type: string
          created_at: string
          created_by_user_id: string | null
          description: string
          id: string
          lead_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type?: string
          created_at?: string
          created_by_user_id?: string | null
          description: string
          id?: string
          lead_id: string
          user_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          created_by_user_id?: string | null
          description?: string
          id?: string
          lead_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string | null
          business_name: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          converted_location_id: string | null
          created_at: string
          created_by_user_id: string | null
          estimated_machines: number | null
          estimated_revenue: number | null
          id: string
          next_follow_up: string | null
          notes: string | null
          priority: string | null
          source: string | null
          status: string
          target_install_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          business_name: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          converted_location_id?: string | null
          created_at?: string
          created_by_user_id?: string | null
          estimated_machines?: number | null
          estimated_revenue?: number | null
          id?: string
          next_follow_up?: string | null
          notes?: string | null
          priority?: string | null
          source?: string | null
          status?: string
          target_install_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          business_name?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          converted_location_id?: string | null
          created_at?: string
          created_by_user_id?: string | null
          estimated_machines?: number | null
          estimated_revenue?: number | null
          id?: string
          next_follow_up?: string | null
          notes?: string | null
          priority?: string | null
          source?: string | null
          status?: string
          target_install_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_converted_location_id_fkey"
            columns: ["converted_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      location_agreements: {
        Row: {
          agreement_date: string | null
          created_at: string | null
          end_date: string | null
          flat_fee_amount: number | null
          id: string
          location_id: string
          notice_period: string | null
          payment_method: string | null
          payment_type: string | null
          provider_address: string | null
          provider_contact: string | null
          provider_name: string | null
          revenue_share_percentage: number | null
          start_date: string | null
        }
        ComputedFields: never
        Insert: {
          agreement_date?: string | null
          created_at?: string | null
          end_date?: string | null
          flat_fee_amount?: number | null
          id?: string
          location_id: string
          notice_period?: string | null
          payment_method?: string | null
          payment_type?: string | null
          provider_address?: string | null
          provider_contact?: string | null
          provider_name?: string | null
          revenue_share_percentage?: number | null
          start_date?: string | null
        }
        Update: {
          agreement_date?: string | null
          created_at?: string | null
          end_date?: string | null
          flat_fee_amount?: number | null
          id?: string
          location_id?: string
          notice_period?: string | null
          payment_method?: string | null
          payment_type?: string | null
          provider_address?: string | null
          provider_contact?: string | null
          provider_name?: string | null
          revenue_share_percentage?: number | null
          start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "location_agreements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      location_machines: {
        Row: {
          cash_collected_at: string | null
          commission_rate: number | null
          cost_per_play: number | null
          count: number | null
          custom_label: string | null
          id: string
          installed_at: string | null
          is_card_enabled: boolean | null
          last_nayax_sync: string | null
          location_id: string
          machine_type: string
          nayax_machine_id: string | null
          unit_code: string | null
          win_probability: number | null
        }
        ComputedFields: never
        Insert: {
          cash_collected_at?: string | null
          commission_rate?: number | null
          cost_per_play?: number | null
          count?: number | null
          custom_label?: string | null
          id?: string
          installed_at?: string | null
          is_card_enabled?: boolean | null
          last_nayax_sync?: string | null
          location_id: string
          machine_type: string
          nayax_machine_id?: string | null
          unit_code?: string | null
          win_probability?: number | null
        }
        Update: {
          cash_collected_at?: string | null
          commission_rate?: number | null
          cost_per_play?: number | null
          count?: number | null
          custom_label?: string | null
          id?: string
          installed_at?: string | null
          is_card_enabled?: boolean | null
          last_nayax_sync?: string | null
          location_id?: string
          machine_type?: string
          nayax_machine_id?: string | null
          unit_code?: string | null
          win_probability?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "location_machines_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address: string | null
          collection_frequency_days: number | null
          commission_rate: number | null
          contact_email: string | null
          contact_person: string | null
          contact_phone: string | null
          created_at: string | null
          geofence_radius_m: number
          id: string
          is_active: boolean | null
          last_collection_date: string | null
          latitude: number | null
          longitude: number | null
          name: string
          notes: string | null
          portal_enabled: boolean
          portal_token: string | null
          restock_day_of_week: number | null
          slug: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          collection_frequency_days?: number | null
          commission_rate?: number | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string | null
          geofence_radius_m?: number
          id?: string
          is_active?: boolean | null
          last_collection_date?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          notes?: string | null
          portal_enabled?: boolean
          portal_token?: string | null
          restock_day_of_week?: number | null
          slug?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          address?: string | null
          collection_frequency_days?: number | null
          commission_rate?: number | null
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string | null
          geofence_radius_m?: number
          id?: string
          is_active?: boolean | null
          last_collection_date?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          notes?: string | null
          portal_enabled?: boolean
          portal_token?: string | null
          restock_day_of_week?: number | null
          slug?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      machine_collections: {
        Row: {
          bag_label: string | null
          coins_inserted: number
          collection_date: string
          created_at: string | null
          id: string
          location_id: string
          machine_id: string
          meter_reading_end: number | null
          meter_reading_start: number | null
          notes: string | null
          prizes_won: number
          revenue_entry_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bag_label?: string | null
          coins_inserted?: number
          collection_date?: string
          created_at?: string | null
          id?: string
          location_id: string
          machine_id: string
          meter_reading_end?: number | null
          meter_reading_start?: number | null
          notes?: string | null
          prizes_won?: number
          revenue_entry_id?: string | null
          user_id: string
        }
        Update: {
          bag_label?: string | null
          coins_inserted?: number
          collection_date?: string
          created_at?: string | null
          id?: string
          location_id?: string
          machine_id?: string
          meter_reading_end?: number | null
          meter_reading_start?: number | null
          notes?: string | null
          prizes_won?: number
          revenue_entry_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_collections_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_collections_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "location_machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_collections_revenue_entry_id_fkey"
            columns: ["revenue_entry_id"]
            isOneToOne: false
            referencedRelation: "revenue_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_reports: {
        Row: {
          created_at: string
          description: string
          id: string
          issue_type: string
          machine_id: string
          reporter_contact: string | null
          reporter_name: string | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by_user_id: string | null
          severity: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          issue_type?: string
          machine_id: string
          reporter_contact?: string | null
          reporter_name?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          severity?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          issue_type?: string
          machine_id?: string
          reporter_contact?: string | null
          reporter_name?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          severity?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_reports_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "location_machines"
            referencedColumns: ["id"]
          },
        ]
      }
      mileage_entries: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by_user_id: string | null
          date: string
          end_location: string
          gps_distance_meters: number | null
          gps_end_lat: number | null
          gps_end_lng: number | null
          gps_start_lat: number | null
          gps_start_lng: number | null
          id: string
          is_round_trip: boolean
          location_id: string | null
          miles: number
          notes: string | null
          odometer_end: number | null
          odometer_start: number | null
          purpose: string | null
          route_id: string | null
          start_location: string
          started_at: string | null
          status: string | null
          tracking_mode: string | null
          user_id: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by_user_id?: string | null
          date?: string
          end_location: string
          gps_distance_meters?: number | null
          gps_end_lat?: number | null
          gps_end_lng?: number | null
          gps_start_lat?: number | null
          gps_start_lng?: number | null
          id?: string
          is_round_trip?: boolean
          location_id?: string | null
          miles: number
          notes?: string | null
          odometer_end?: number | null
          odometer_start?: number | null
          purpose?: string | null
          route_id?: string | null
          start_location: string
          started_at?: string | null
          status?: string | null
          tracking_mode?: string | null
          user_id: string
          vehicle_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by_user_id?: string | null
          date?: string
          end_location?: string
          gps_distance_meters?: number | null
          gps_end_lat?: number | null
          gps_end_lng?: number | null
          gps_start_lat?: number | null
          gps_start_lng?: number | null
          id?: string
          is_round_trip?: boolean
          location_id?: string | null
          miles?: number
          notes?: string | null
          odometer_end?: number | null
          odometer_start?: number | null
          purpose?: string | null
          route_id?: string | null
          start_location?: string
          started_at?: string | null
          status?: string | null
          tracking_mode?: string | null
          user_id?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mileage_entries_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mileage_entries_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "mileage_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mileage_entries_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      mileage_route_stops: {
        Row: {
          created_at: string
          custom_location_name: string | null
          id: string
          location_id: string | null
          miles_from_previous: number | null
          notes: string | null
          route_id: string
          stop_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_location_name?: string | null
          id?: string
          location_id?: string | null
          miles_from_previous?: number | null
          notes?: string | null
          route_id: string
          stop_order?: number
        }
        Update: {
          created_at?: string
          custom_location_name?: string | null
          id?: string
          location_id?: string | null
          miles_from_previous?: number | null
          notes?: string | null
          route_id?: string
          stop_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "mileage_route_stops_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mileage_route_stops_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "mileage_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      mileage_routes: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_round_trip: boolean | null
          name: string
          next_scheduled_date: string | null
          schedule_day_of_week: number | null
          schedule_frequency_days: number | null
          total_miles: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_round_trip?: boolean | null
          name: string
          next_scheduled_date?: string | null
          schedule_day_of_week?: number | null
          schedule_frequency_days?: number | null
          total_miles?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_round_trip?: boolean | null
          name?: string
          next_scheduled_date?: string | null
          schedule_day_of_week?: number | null
          schedule_frequency_days?: number | null
          total_miles?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      nayax_cron_config: {
        Row: {
          id: number
          secret: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          secret?: string
        }
        Update: {
          id?: number
          secret?: string
        }
        Relationships: []
      }
      nayax_settings: {
        Row: {
          created_at: string
          id: string
          ingest_token: string | null
          is_connected: boolean | null
          last_sync: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ingest_token?: string | null
          is_connected?: boolean | null
          last_sync?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ingest_token?: string | null
          is_connected?: boolean | null
          last_sync?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      nayax_sync_runs: {
        Row: {
          error: string | null
          finished_at: string | null
          id: string
          machines_checked: number
          rows_upserted: number
          started_at: string
          status: string
          trigger: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          finished_at?: string | null
          id?: string
          machines_checked?: number
          rows_upserted?: number
          started_at?: string
          status?: string
          trigger?: string
          user_id?: string | null
        }
        Update: {
          error?: string | null
          finished_at?: string | null
          id?: string
          machines_checked?: number
          rows_upserted?: number
          started_at?: string
          status?: string
          trigger?: string
          user_id?: string | null
        }
        Relationships: []
      }
      nayax_transactions: {
        Row: {
          amount: number
          card_brand: string | null
          id: string
          machine_id: string | null
          machine_name: string | null
          nayax_machine_id: string | null
          nayax_transaction_id: string
          payment_method: string | null
          raw_data: Json | null
          revenue_entry_id: string | null
          synced_at: string
          transaction_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          card_brand?: string | null
          id?: string
          machine_id?: string | null
          machine_name?: string | null
          nayax_machine_id?: string | null
          nayax_transaction_id: string
          payment_method?: string | null
          raw_data?: Json | null
          revenue_entry_id?: string | null
          synced_at?: string
          transaction_date: string
          user_id: string
        }
        Update: {
          amount?: number
          card_brand?: string | null
          id?: string
          machine_id?: string | null
          machine_name?: string | null
          nayax_machine_id?: string | null
          nayax_transaction_id?: string
          payment_method?: string | null
          raw_data?: Json | null
          revenue_entry_id?: string | null
          synced_at?: string
          transaction_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nayax_transactions_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "location_machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nayax_transactions_revenue_entry_id_fkey"
            columns: ["revenue_entry_id"]
            isOneToOne: false
            referencedRelation: "revenue_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          email_notifications_enabled: boolean | null
          full_name: string | null
          id: string
          qr_logo_url: string | null
          terms_accepted_at: string | null
          terms_accepted_version: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          email_notifications_enabled?: boolean | null
          full_name?: string | null
          id?: string
          qr_logo_url?: string | null
          terms_accepted_at?: string | null
          terms_accepted_version?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          email?: string | null
          email_notifications_enabled?: boolean | null
          full_name?: string | null
          id?: string
          qr_logo_url?: string | null
          terms_accepted_at?: string | null
          terms_accepted_version?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      recurring_revenue: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          frequency: string
          id: string
          is_active: boolean
          location_id: string | null
          next_due_date: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          frequency?: string
          id?: string
          is_active?: boolean
          location_id?: string | null
          next_due_date: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          frequency?: string
          id?: string
          is_active?: boolean
          location_id?: string | null
          next_due_date?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_revenue_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_dismissals: {
        Row: {
          created_at: string
          dismissed_at: string
          id: string
          snoozed_until: string | null
          source_id: string
          source_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dismissed_at?: string
          id?: string
          snoozed_until?: string | null
          source_id: string
          source_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dismissed_at?: string
          id?: string
          snoozed_until?: string | null
          source_id?: string
          source_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminder_preferences: {
        Row: {
          created_at: string
          id: string
          install_days_before: number
          install_enabled: boolean
          lead_followup_days_before: number
          lead_followup_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          install_days_before?: number
          install_enabled?: boolean
          lead_followup_days_before?: number
          lead_followup_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          install_days_before?: number
          install_enabled?: boolean
          lead_followup_days_before?: number
          lead_followup_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      revenue_entries: {
        Row: {
          amount: number
          category: string | null
          created_at: string | null
          created_by_user_id: string | null
          date: string
          id: string
          location_id: string | null
          machine_type: string | null
          nayax_day: string | null
          nayax_kind: string | null
          notes: string | null
          receipt_url: string | null
          service_period_end: string | null
          service_period_start: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          date: string
          id?: string
          location_id?: string | null
          machine_type?: string | null
          nayax_day?: string | null
          nayax_kind?: string | null
          notes?: string | null
          receipt_url?: string | null
          service_period_end?: string | null
          service_period_start?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          date?: string
          id?: string
          location_id?: string | null
          machine_type?: string | null
          nayax_day?: string | null
          nayax_kind?: string | null
          notes?: string | null
          receipt_url?: string | null
          service_period_end?: string | null
          service_period_start?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revenue_entries_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      route_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          current_stop_index: number
          id: string
          mileage_entry_id: string | null
          route_id: string
          started_at: string
          status: string
          stop_data: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_stop_index?: number
          id?: string
          mileage_entry_id?: string | null
          route_id: string
          started_at?: string
          status?: string
          stop_data?: Json | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_stop_index?: number
          id?: string
          mileage_entry_id?: string | null
          route_id?: string
          started_at?: string
          status?: string
          stop_data?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_runs_mileage_entry_id_fkey"
            columns: ["mileage_entry_id"]
            isOneToOne: false
            referencedRelation: "mileage_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_runs_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "mileage_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_run_history: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          returned_items: Json | null
          run_date: string
          total_items: number
          total_products: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          returned_items?: Json | null
          run_date?: string
          total_items?: number
          total_products?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          returned_items?: Json | null
          run_date?: string
          total_items?: number
          total_products?: number
          user_id?: string
        }
        Relationships: []
      }
      task_assignments: {
        Row: {
          assignee_user_id: string
          completed_at: string | null
          created_at: string | null
          description: string | null
          due_date: string | null
          id: string
          maintenance_report_id: string | null
          owner_user_id: string
          priority: string | null
          status: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          assignee_user_id: string
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          maintenance_report_id?: string | null
          owner_user_id: string
          priority?: string | null
          status?: string
          title?: string | null
        }
        Update: {
          assignee_user_id?: string
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          maintenance_report_id?: string | null
          owner_user_id?: string
          priority?: string | null
          status?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_assignments_maintenance_report_id_fkey"
            columns: ["maintenance_report_id"]
            isOneToOne: false
            referencedRelation: "maintenance_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      team_member_permissions: {
        Row: {
          can_assign_tasks: boolean | null
          can_manage_maintenance: boolean | null
          can_view_documents: boolean | null
          can_view_inventory: boolean | null
          can_view_leads: boolean | null
          can_view_locations: boolean | null
          can_view_maintenance: boolean | null
          can_view_mileage: boolean | null
          can_view_reports: boolean | null
          can_view_revenue: boolean | null
          created_at: string | null
          id: string
          photo_verification: string
          team_member_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          can_assign_tasks?: boolean | null
          can_manage_maintenance?: boolean | null
          can_view_documents?: boolean | null
          can_view_inventory?: boolean | null
          can_view_leads?: boolean | null
          can_view_locations?: boolean | null
          can_view_maintenance?: boolean | null
          can_view_mileage?: boolean | null
          can_view_reports?: boolean | null
          can_view_revenue?: boolean | null
          created_at?: string | null
          id?: string
          photo_verification?: string
          team_member_id: string
          updated_at?: string | null
        }
        Update: {
          can_assign_tasks?: boolean | null
          can_manage_maintenance?: boolean | null
          can_view_documents?: boolean | null
          can_view_inventory?: boolean | null
          can_view_leads?: boolean | null
          can_view_locations?: boolean | null
          can_view_maintenance?: boolean | null
          can_view_mileage?: boolean | null
          can_view_reports?: boolean | null
          can_view_revenue?: boolean | null
          created_at?: string | null
          id?: string
          photo_verification?: string
          team_member_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_member_permissions_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          id: string
          invited_at: string | null
          invited_email: string
          member_user_id: string | null
          owner_user_id: string
          role: Database["public"]["Enums"]["team_role"]
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          id?: string
          invited_at?: string | null
          invited_email: string
          member_user_id?: string | null
          owner_user_id: string
          role?: Database["public"]["Enums"]["team_role"]
          status?: string
          updated_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          id?: string
          invited_at?: string | null
          invited_email?: string
          member_user_id?: string | null
          owner_user_id?: string
          role?: Database["public"]["Enums"]["team_role"]
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_feedback: {
        Row: {
          created_at: string | null
          description: string
          feedback_type: string
          id: string
          page_url: string | null
          status: string | null
          user_email: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description: string
          feedback_type?: string
          id?: string
          page_url?: string | null
          status?: string | null
          user_email?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string
          feedback_type?: string
          id?: string
          page_url?: string | null
          status?: string | null
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string | null
          dashboard_layout: Json | null
          id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dashboard_layout?: Json | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          dashboard_layout?: Json | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_schedules: {
        Row: {
          created_at: string
          day_of_week: number | null
          frequency_days: number | null
          id: string
          last_completed_date: string | null
          next_scheduled_date: string | null
          schedule_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week?: number | null
          frequency_days?: number | null
          id?: string
          last_completed_date?: string | null
          next_scheduled_date?: string | null
          schedule_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          day_of_week?: number | null
          frequency_days?: number | null
          id?: string
          last_completed_date?: string | null
          next_scheduled_date?: string | null
          schedule_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          created_at: string
          id: string
          last_recorded_odometer: number | null
          license_plate: string | null
          make: string | null
          model: string | null
          name: string
          updated_at: string
          user_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_recorded_odometer?: number | null
          license_plate?: string | null
          make?: string | null
          model?: string | null
          name: string
          updated_at?: string
          user_id: string
          year?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          last_recorded_odometer?: number | null
          license_plate?: string | null
          make?: string | null
          model?: string | null
          name?: string
          updated_at?: string
          user_id?: string
          year?: number | null
        }
        Relationships: []
      }
      warehouse_zones: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          warehouse_id: string
          zone_type: Database["public"]["Enums"]["zone_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          warehouse_id: string
          zone_type?: Database["public"]["Enums"]["zone_type"]
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          warehouse_id?: string
          zone_type?: Database["public"]["Enums"]["zone_type"]
        }
        Relationships: [
          {
            foreignKeyName: "warehouse_zones_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      warehouses: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          id: string
          is_default: boolean
          name: string
          notes: string | null
          state: string | null
          user_id: string
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          notes?: string | null
          state?: string | null
          user_id: string
          zip?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          notes?: string | null
          state?: string | null
          user_id?: string
          zip?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      nayax_daily_rollup: {
        Row: {
          machine_id: string | null
          machine_name: string | null
          nayax_machine_id: string | null
          revenue: number | null
          sale_day: string | null
          user_id: string | null
          vend_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "nayax_transactions_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "location_machines"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_effective_owner_id: {
        Args: { current_user_id: string }
        Returns: string
      }
      get_location_portal: {
        Args: { portal_token_input: string }
        Returns: {
          address: string
          location_id: string
          location_name: string
          machines: Json
        }[]
      }
      get_location_portal_statements: {
        Args: { portal_token_input: string }
        Returns: {
          commission_amount: number
          commission_paid: boolean
          commission_paid_at: string
          commission_percentage: number
          created_at: string
          end_date: string
          id: string
          machine_count: number
          start_date: string
          total_revenue: number
        }[]
      }
      get_machine_by_slug: {
        Args: { location_slug: string; machine_unit_code: string }
        Returns: {
          custom_label: string
          location_name: string
          machine_id: string
          machine_type: string
        }[]
      }
      get_machine_owner: { Args: { machine_uuid: string }; Returns: string }
      get_machine_public_info: {
        Args: { machine_uuid: string }
        Returns: {
          custom_label: string
          location_name: string
          machine_type: string
        }[]
      }
      get_team_role: {
        Args: { checking_user_id: string; owner_id: string }
        Returns: Database["public"]["Enums"]["team_role"]
      }
      has_team_permission: {
        Args: {
          checking_user_id: string
          owner_id: string
          permission_name: string
        }
        Returns: boolean
      }
      refresh_nayax_revenue: {
        Args: { _day: string; _machine: string; _user: string }
        Returns: undefined
      }
    }
    Enums: {
      inventory_location_type: "warehouse" | "business_location"
      team_role:
        | "owner"
        | "manager"
        | "technician"
        | "supervisor"
        | "route_driver"
        | "inventory_clerk"
        | "sales_manager"
      zone_type: "tote" | "shelf" | "bin" | "section" | "other"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      inventory_location_type: ["warehouse", "business_location"],
      team_role: [
        "owner",
        "manager",
        "technician",
        "supervisor",
        "route_driver",
        "inventory_clerk",
        "sales_manager",
      ],
      zone_type: ["tote", "shelf", "bin", "section", "other"],
    },
  },
} as const
