export type SettingValue = string | number | boolean | null | string[] | undefined;
export type Settings = Record<string, SettingValue>;

export type BlockJson = {
  type: string;
  disabled?: boolean;
  settings?: Settings;
  blocks?: Record<string, BlockJson>;
  block_order?: string[];
};

export type SectionJson = {
  type: string;
  disabled?: boolean;
  settings?: Settings;
  blocks?: Record<string, BlockJson>;
  block_order?: string[];
  custom_css?: string[];
};

export type SectionData = SectionJson & { id: string };
export type BlockData = BlockJson & { id: string };

export type TemplateJson = {
  layout?: string | false;
  wrapper?: string;
  sections: Record<string, SectionJson>;
  order: string[];
};

export type SectionGroupJson = TemplateJson & { type: string; name: string };

export type ThemeSettings = {
  logo: string;
  logo_width: number;
  logo_width_mobile: number;
  favicon: string;
  max_page_width: string;
  min_page_margin: number;
  background_color: string;
  foreground_color: string;
  brand_color: string;
  success_color: string;
  rating_color: string;
  input_corner_radius: number;
  [k: string]: SettingValue;
};
