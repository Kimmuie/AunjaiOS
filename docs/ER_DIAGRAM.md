erDiagram
    USERS ||--o{ USER_EXPENSES : submits
    USERS ||--o{ USER_EXPENSES : approves
    USERS ||--o{ EQUIPMENT_ITEMS : creates
    USERS ||--o{ TEAM_MEMBERS : belongs_to
    USERS ||--o{ TEAM_MEMBERS : edits_commission
    USERS ||--o{ LEDGER_CATEGORIES : manages
    USERS ||--o{ LEDGER_ITEMS : manages
    TEAMS ||--o{ TEAM_MEMBERS : has
    TEAMS ||--o{ TEAM_EQUIPMENT_STATUS : tracks
    TEAMS ||--o{ JOBS : responsible_for
    EQUIPMENT_ITEMS ||--o{ TEAM_EQUIPMENT_STATUS : assigned_to
    CUSTOMERS ||--o{ CUSTOMER_PLACES : has
    CUSTOMERS ||--o{ JOBS : books
    CUSTOMERS ||--o{ PROMOTION_CLAIMS : claims
    PROMOTIONS ||--o{ PROMOTION_CLAIMS : has
    JOBS ||--o{ PROMOTION_CLAIMS : qualifies_via
    SERVICES ||--o{ SERVICE_TIERS : has_tiers
    SERVICES ||--o{ JOB_ITEMS : priced_in
    SERVICE_TIERS ||--o{ JOB_ITEMS : selected_tier
    CUSTOMER_PLACES ||--o{ JOBS : located_at
    JOBS ||--o{ JOB_ITEMS : contains
    JOBS ||--o{ JOB_COST_ADJUSTMENTS : adjusts
    JOB_ITEMS ||--o{ COMMISSION_LINES : generates
    JOBS ||--o{ COMMISSION_RUNS : calculates
    USERS ||--o{ COMMISSION_RUNS : approves
    COMMISSION_RUNS ||--o{ COMMISSION_LINES : breaks_down
    TEAMS ||--o{ COMMISSION_LINES : earns
    USERS ||--o{ COMMISSION_LINES : receives
    LEDGER_CATEGORIES ||--o{ LEDGER_ITEMS : groups
    LEDGER_CATEGORIES ||--o{ LEDGER_ENTRIES : categorizes
    LEDGER_ITEMS ||--o{ LEDGER_ENTRIES : records
    LEDGER_ENTRIES }o--o| JOBS : references
    LEDGER_ENTRIES }o--o| USER_EXPENSES : references
    LEDGER_ENTRIES }o--o| COMMISSION_LINES : references

    USERS {
        uuid id PK
        string full_name
        string email UK
        string phone UK
        string role "cancel|awaiting|technician|admin|owner"
        string avatar_url
        timestamp created_at
    }
    USER_EXPENSES {
        uuid id PK
        uuid user_id FK
        string item_name "ชื่อรายการ"
        date expense_date "date"
        decimal amount "จำนวน"
        string status "pending|approved|rejected"
        uuid approved_by FK
        timestamp created_at
    }
    EQUIPMENT_ITEMS {
        uuid id PK
        string name
        uuid created_by FK "admin or owner only"
    }
    TEAMS {
        uuid id PK
        string team_name "ชื่อทีม"
        string vehicle_used "รถที่ใช้"
    }
    TEAM_MEMBERS {
        uuid id PK
        uuid team_id FK
        uuid user_id FK "รายชื่อช่าง"
        string member_role "lead|tech"
        string status "available|absent"
        decimal commission_pct "editable by admin/owner"
        uuid commission_updated_by FK
        timestamp updated_at
    }
    TEAM_EQUIPMENT_STATUS {
        uuid id PK
        uuid team_id FK
        uuid equipment_item_id FK
        string status
    }
    CUSTOMERS {
        uuid id PK
        string name "ชื่อ"
        string customer_type "ประเภทลูกค้า"
        string tax_id "เลขกำกับภาษี"
        string company_address "ที่อยู่บริษัท"
        string line_id "Line"
        string facebook "Facebook"
        string contact_phone "เบอร์โทรศัพท์ติดต่อ"
        string notes
        timestamp created_at
    }
    CUSTOMER_PLACES {
        uuid id PK
        uuid customer_id FK
        string place_name "สถานที่"
        string google_maps_url "Google Maps URL"
        string label
        decimal lat
        decimal lng
        boolean is_default
    }
    PROMOTIONS {
        uuid id PK
        string code UK
        string name
        string promo_type "stamp_card|discount_pct|discount_amt|bundle"
        decimal discount_value
        decimal min_spend
        int stamp_goal "e.g. 6"
        date start_date
        date end_date
        boolean is_active
    }
    PROMOTION_CLAIMS {
        uuid id PK
        uuid promotion_id FK
        uuid customer_id FK
        uuid job_id FK
        int stamps_earned
        int stamps_required "e.g. 6"
        decimal qualifying_spend
        uuid reviewed_by FK
        timestamp created_at
    }
    SERVICES {
        uuid id PK
        string code
        string name
        string ac_type "ชนิด"
        int btu_min "BTU เริ่มต้น"
        int btu_max "BTU สิ้นสุด"
        boolean is_active
    }
    SERVICE_TIERS {
        uuid id PK
        uuid service_id FK
        string tier_type "normal|special|coil_hang|major_wash|repair|uninstall|install|buy_install|buy_back|inspect|special_case"
        decimal price
        boolean is_custom_price
        string service_schedule "กำหนดการบริการ"
        string warranty_terms "เงื่อนไขประกัน"
        string commission_type "percent|fixed"
        decimal commission_value "อัตราค่าคอมมิชชั่น"
    }
    JOBS {
        uuid id PK
        string job_number UK
        uuid customer_id FK
        uuid place_id FK
        uuid team_id FK "ทีมช่างผู้รับผิดชอบ (1 ทีม)"
        date scheduled_date "วันที่นัดหมาย"
        string time_slot "ช่วงเวลาเข้าบริการ"
        time scheduled_start
        time scheduled_end
        string status "สถานะงาน"
        string draft_status "draft|finalized"
        decimal total_amount "calculated locally"
        timestamp created_at
    }
    JOB_ITEMS {
        uuid id PK
        uuid job_id FK
        uuid service_id FK
        uuid service_tier_id FK
        string item_type "clean_normal|clean_special|coil_hang|major_wash|repair|install|buy_install|buy_back|inspect|special_case"
        string ac_type
        int btu
        int qty
        string brand
        string model
        decimal unit_price
        decimal line_total
        string note
        jsonb extra_fields
    }
    JOB_COST_ADJUSTMENTS {
        uuid id PK
        uuid job_id FK
        string adj_type "deposit|discount|extra_charge"
        string description
        decimal unit_price
        int qty
        decimal amount
        string note
        jsonb extra_fields
    }
    COMMISSION_RUNS {
        uuid id PK
        uuid job_id FK
        date period_start
        date period_end
        string status "pending_approve|approve"
        decimal custom_amount
        uuid approved_by FK
        timestamp approved_at
    }
    COMMISSION_LINES {
        uuid id PK
        uuid commission_run_id FK
        uuid team_id FK
        uuid user_id FK
        uuid job_item_id FK
        string commission_type "percent|fixed"
        decimal commission_value
        decimal base_amount
        decimal commission_amount
    }
    LEDGER_CATEGORIES {
        uuid id PK
        string name "ชื่อหมวดหมู่"
        uuid updated_by FK "admin or owner only"
        timestamp updated_at
    }
    LEDGER_ITEMS {
        uuid id PK
        string name "ชื่อรายการ"
        uuid category_id FK "Ledger หมวดหมู่"
        uuid updated_by FK "admin or owner only"
        timestamp updated_at
    }
    LEDGER_ENTRIES {
        uuid id PK
        timestamp occurred_at "เวลาและวันที่"
        date entry_date "วันที่"
        uuid ledger_item_id FK "รายการ"
        uuid ledger_category_id FK "หมวดหมู่"
        string note "หมายเหตุ"
        decimal amount "ยอดเงิน"
        uuid job_id FK
        uuid user_expense_id FK
        uuid commission_line_id FK
    }
