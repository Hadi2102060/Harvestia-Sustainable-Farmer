create table if not exists public.farming_facts (
  id uuid primary key default gen_random_uuid(),
  fact text not null,
  category text not null,
  tip text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crop_calendar_schedules (
  id uuid primary key default gen_random_uuid(),
  crop text not null,
  season text not null,
  sowing text not null,
  fertilizer text not null,
  harvest text not null,
  tip text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.farming_facts enable row level security;
alter table public.crop_calendar_schedules enable row level security;

create policy "Anyone can read farming facts" on public.farming_facts for select using (true);
create policy "Admins manage farming facts" on public.farming_facts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Anyone can read crop calendar schedules" on public.crop_calendar_schedules for select using (true);
create policy "Admins manage crop calendar schedules" on public.crop_calendar_schedules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

insert into public.farming_facts (fact, category, tip) values
('Earthworms can process their own body weight in soil every day, helping aerate it.', 'Soil Health', 'Encourage earthworms by adding organic matter such as compost.'),
('A mature oak tree can produce enough oxygen for two people for a year.', 'Environmental', 'Plant native trees around the farm for habitat and shade.'),
('Cover crops can increase soil organic matter when properly managed.', 'Sustainable Farming', 'Grow cover crops such as clover or rye during off-seasons.'),
('Crop rotation can reduce pest pressure compared with continuous monoculture.', 'Pest Management', 'Rotate crops from different plant families to interrupt pest cycles.'),
('Mycorrhizal fungi expand the effective root area of many plants.', 'Soil Biology', 'Limit unnecessary tillage to protect beneficial soil fungi.'),
('Companion planting can support beneficial insects and crop diversity.', 'Integrated Farming', 'Combine compatible crops and observe results on your farm.'),
('Topsoil forms very slowly and can take centuries to replace.', 'Soil Conservation', 'Reduce erosion with ground cover, contouring and careful tillage.'),
('Beneficial insects help control many agricultural pests.', 'Biological Control', 'Provide flowering plants and shelter for beneficial insects.')
on conflict do nothing;

insert into public.crop_calendar_schedules (crop, season, sowing, fertilizer, harvest, tip) values
('Boro Rice', 'Rabi', 'November – January', 'At transplanting and 15, 30 and 45 days after transplanting', 'April – May', 'Maintain shallow water after transplanting and consider alternate wetting and drying.'),
('Wheat', 'Rabi', 'November – December', 'At sowing and around 21 days after the first irrigation', 'March – April', 'Timely sowing helps avoid terminal heat.'),
('Potato', 'Rabi', 'October – November', 'At planting and during earthing up at 30–35 days', 'January – February', 'Inspect regularly for late blight during cool, humid weather.'),
('Aus Rice / Jute', 'Kharif-1', 'March – April', 'Around 20 and 40 days after sowing', 'July – August', 'Control weeds early and provide drainage for heavy rain.'),
('Aman Rice', 'Kharif-2', 'June – August', 'Around 15 and 35 days after transplanting', 'November – December', 'Use supplemental irrigation if rainfall is insufficient.')
on conflict do nothing;
