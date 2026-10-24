export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          image_url: string | null;
          is_active: boolean;
          name: string;
          slug: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          created_at: string;
          email: string;
          first_order_at: string | null;
          id: string;
          last_order_at: string | null;
          order_count: number;
          phone: string;
          total_value: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          first_order_at?: string | null;
          id?: string;
          last_order_at?: string | null;
          order_count?: number;
          phone: string;
          total_value?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          first_order_at?: string | null;
          id?: string;
          last_order_at?: string | null;
          order_count?: number;
          phone?: string;
          total_value?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          additional_charges: number;
          base_unit_price: number;
          cake_message: string | null;
          created_at: string;
          customizations: Json;
          design_notes: string | null;
          egg_type: string | null;
          flavor_name: string | null;
          id: string;
          line_total: number;
          order_id: string;
          product_id: string | null;
          product_name: string;
          quantity: number;
          reference_image_path: string | null;
          size_label: string | null;
          unit_price: number;
        };
        Insert: {
          additional_charges?: number;
          base_unit_price: number;
          cake_message?: string | null;
          created_at?: string;
          customizations?: Json;
          design_notes?: string | null;
          egg_type?: string | null;
          flavor_name?: string | null;
          id?: string;
          line_total: number;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          quantity: number;
          reference_image_path?: string | null;
          size_label?: string | null;
          unit_price: number;
        };
        Update: {
          additional_charges?: number;
          base_unit_price?: number;
          cake_message?: string | null;
          created_at?: string;
          customizations?: Json;
          design_notes?: string | null;
          egg_type?: string | null;
          flavor_name?: string | null;
          id?: string;
          line_total?: number;
          order_id?: string;
          product_id?: string | null;
          product_name?: string;
          quantity?: number;
          reference_image_path?: string | null;
          size_label?: string | null;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          customer_email: string;
          customer_id: string | null;
          customer_phone: string;
          delivery_fee: number;
          delivery_info: Json | null;
          fulfilment: string;
          id: string;
          notes: string | null;
          order_number: string;
          status: string;
          subtotal: number;
          total: number;
          updated_at: string;
          whatsapp_message: string | null;
        };
        Insert: {
          created_at?: string;
          customer_email: string;
          customer_id?: string | null;
          customer_phone: string;
          delivery_fee?: number;
          delivery_info?: Json | null;
          fulfilment: string;
          id?: string;
          notes?: string | null;
          order_number: string;
          status?: string;
          subtotal: number;
          total: number;
          updated_at?: string;
          whatsapp_message?: string | null;
        };
        Update: {
          created_at?: string;
          customer_email?: string;
          customer_id?: string | null;
          customer_phone?: string;
          delivery_fee?: number;
          delivery_info?: Json | null;
          fulfilment?: string;
          id?: string;
          notes?: string | null;
          order_number?: string;
          status?: string;
          subtotal?: number;
          total?: number;
          updated_at?: string;
          whatsapp_message?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      product_customizations: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          name: string;
          product_id: string;
          surcharge: number;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          name: string;
          product_id: string;
          surcharge?: number;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          name?: string;
          product_id?: string;
          surcharge?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_customizations_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_flavors: {
        Row: {
          created_at: string;
          display_order: number;
          id: string;
          is_available: boolean;
          name: string;
          product_id: string;
          surcharge: number;
        };
        Insert: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_available?: boolean;
          name: string;
          product_id: string;
          surcharge?: number;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_available?: boolean;
          name?: string;
          product_id?: string;
          surcharge?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_flavors_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          alt: string | null;
          created_at: string;
          display_order: number;
          id: string;
          product_id: string;
          url: string;
        };
        Insert: {
          alt?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          product_id: string;
          url: string;
        };
        Update: {
          alt?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          product_id?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_sizes: {
        Row: {
          created_at: string;
          display_order: number;
          id: string;
          label: string;
          price: number;
          product_id: string;
        };
        Insert: {
          created_at?: string;
          display_order?: number;
          id?: string;
          label: string;
          price?: number;
          product_id: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          id?: string;
          label?: string;
          price?: number;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_sizes_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          allow_message: boolean;
          allow_reference_image: boolean;
          base_price: number;
          category_id: string | null;
          created_at: string;
          description: string | null;
          display_order: number;
          egg_option: string;
          eggless_surcharge: number;
          id: string;
          is_active: boolean;
          is_available: boolean;
          is_best_seller: boolean;
          is_featured: boolean;
          is_new: boolean;
          main_image_url: string | null;
          min_quantity: number;
          name: string;
          slug: string;
          unit_label: string | null;
          updated_at: string;
        };
        Insert: {
          allow_message?: boolean;
          allow_reference_image?: boolean;
          base_price?: number;
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          display_order?: number;
          egg_option?: string;
          eggless_surcharge?: number;
          id?: string;
          is_active?: boolean;
          is_available?: boolean;
          is_best_seller?: boolean;
          is_featured?: boolean;
          is_new?: boolean;
          main_image_url?: string | null;
          min_quantity?: number;
          name: string;
          slug: string;
          unit_label?: string | null;
          updated_at?: string;
        };
        Update: {
          allow_message?: boolean;
          allow_reference_image?: boolean;
          base_price?: number;
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          display_order?: number;
          egg_option?: string;
          eggless_surcharge?: number;
          id?: string;
          is_active?: boolean;
          is_available?: boolean;
          is_best_seller?: boolean;
          is_featured?: boolean;
          is_new?: boolean;
          main_image_url?: string | null;
          min_quantity?: number;
          name?: string;
          slug?: string;
          unit_label?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      website_settings: {
        Row: {
          about_content: string;
          address: string | null;
          bakery_name: string;
          business_info: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          delivery_info: string;
          hero_description: string;
          hero_headline: string;
          id: number;
          instagram_handle: string;
          instagram_url: string;
          logo_url: string | null;
          social_links: Json;
          updated_at: string;
          whatsapp_number: string;
        };
        Insert: {
          about_content?: string;
          address?: string | null;
          bakery_name?: string;
          business_info?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          delivery_info?: string;
          hero_description?: string;
          hero_headline?: string;
          id?: number;
          instagram_handle?: string;
          instagram_url?: string;
          logo_url?: string | null;
          social_links?: Json;
          updated_at?: string;
          whatsapp_number?: string;
        };
        Update: {
          about_content?: string;
          address?: string | null;
          bakery_name?: string;
          business_info?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          delivery_info?: string;
          hero_description?: string;
          hero_headline?: string;
          id?: number;
          instagram_handle?: string;
          instagram_url?: string;
          logo_url?: string | null;
          social_links?: Json;
          updated_at?: string;
          whatsapp_number?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_exists: { Args: never; Returns: boolean };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const;
