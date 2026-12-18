export interface DailyCasualties {
  date: string;
  cumulative_killed: number;
  cumulative_injured: number;
  killed_today: number;
  injured_today: number;
}
export interface GazaDailyCasualties extends DailyCasualties {}

export interface WestBankDailyCasualties {
    date: string;
    killed_cum: number;
    injured_cum: number;
}

export interface LebanonDailyCasualties {
  date: string;
  report_source?: string | null;
  report_period?: number | null;
  phase?: number | null;
  killed?: number | null;
  injured?: number | null;
  killed_cum: number | null;
  injured_cum: number | null;
  killed_cum_reported?: number | null;
  injured_cum_reported?: number | null;
}

export interface DatasetSummary {
  gaza?: {
    reports?: number;
    last_update?: string;
    massacres?: number;
    killed?: {
      total?: number;
      children?: number;
      women?: number;
      civil_defence?: number;
      press?: number;
      medical?: number;
    };
    famine?: {
      total?: number;
      children?: number;
    };
    injured?: {
      total?: number;
    };
  };
  west_bank?: {
    reports?: number;
    last_update?: string;
    settler_attacks?: number;
    killed?: {
      total?: number;
      children?: number;
    };
    injured?: {
      total?: number;
      children?: number;
    };
  };
  lebanon?: {
    reports?: number;
    first_report?: string;
    last_update?: string;
    killed?: {
      total?: number;
    };
    injured?: {
      total?: number;
    };
  };
}

export interface Martyr {
  id: number;
  name: string | null;
  en_name: string | null;
  dob?: string | null;
  sex?: "m" | "f" | string | null;
  age: number | null;
  source?: string | null;
}


export interface Summary {
  latest_update_date: string;
  killed: {
    total: number;
    children: number;
    women: number;
    press: number;
    medical: number;
  };
  injured: {
    total: number;
  };
  detained: number;
  killed_genders: {
      male: number;
      female: number;
  };
  killed_age_groups: {
      child: number;
  }
}

export interface InfrastructureDamaged {
    type: string;
    quantity?: number; // Make quantity optional
    destroyed?: number;
    damaged?: number;
    notes: string;
    last_update: string;
}

// Guestbook Entry Type
export interface GuestbookEntry {
  id: number;
  created_at: string;
  content: string;
  author_name: string;
  is_approved: boolean;
}

// Tipe yang terkait dengan otentikasi tidak lagi digunakan secara aktif
// setelah penghapusan fungsionalitas login, tetapi dibiarkan
// untuk menghindari error pada referensi yang mungkin tersisa.
export interface Profile {
  id: string;
  role: 'user' | 'admin';
  username: string | null;
}

// Post type is no longer used for the admin dashboard
export interface Post {
  id: number;
  created_at: string;
  content: string;
  user_id: string;
  profiles: { username: string | null } | null;
}
