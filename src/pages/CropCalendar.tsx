import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CalendarDays, Bell, Plus, Trash2, Sprout } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface CropSchedule {
  crop: string;
  season: 'রবি (Rabi)' | 'খরিফ-১ (Kharif-1)' | 'খরিফ-২ (Kharif-2)';
  sowing: string;
  fertilizer: string;
  harvest: string;
  tip: string;
}

interface Reminder {
  id: string;
  text: string;
  date: string;
  done: boolean;
}

const FALLBACK_CROP_SCHEDULES: CropSchedule[] = [
  {
    crop: 'বোরো ধান (Boro Rice)',
    season: 'রবি (Rabi)',
    sowing: 'নভেম্বর – জানুয়ারি',
    fertilizer: 'রোপণের ১৫, ৩০ ও ৪৫ দিন পর',
    harvest: 'এপ্রিল – মে',
    tip: 'চারা রোপণের পর জমিতে ২-৩ সেমি পানি ধরে রাখুন এবং AWD পদ্ধতি অনুসরণ করুন।',
  },
  {
    crop: 'গম (Wheat)',
    season: 'রবি (Rabi)',
    sowing: 'নভেম্বর – ডিসেম্বর',
    fertilizer: 'বপনের সময় ও ২১ দিন পর (প্রথম সেচে)',
    harvest: 'মার্চ – এপ্রিল',
    tip: 'অতিরিক্ত তাপমাত্রা এড়াতে নভেম্বরের মাঝামাঝি বীজ বপন করা সবচেয়ে ভালো।',
  },
  {
    crop: 'আলু (Potato)',
    season: 'রবি (Rabi)',
    sowing: 'অক্টোবর – নভেম্বর',
    fertilizer: 'রোপণের সময় ও ৩০-৩৫ দিন পর মাটি তোলার সময়',
    harvest: 'জানুয়ারি – ফেব্রুয়ারি',
    tip: 'শীত ও কুয়াশায় নাবী ধসা (Late Blight) রোগ থেকে বাঁচতে নিয়মিত জমি পর্যবেক্ষণ করুন।',
  },
  {
    crop: 'আউশ ধান / পাট (Aus / Jute)',
    season: 'খরিফ-১ (Kharif-1)',
    sowing: 'মার্চ – এপ্রিল',
    fertilizer: 'বপনের ২০ ও ৪০ দিন পর',
    harvest: 'জুলাই – আগস্ট',
    tip: 'আগাছা দমন ও বৃষ্টির পানি নিষ্কাশনের ব্যবস্থা রাখুন।',
  },
  {
    crop: 'আমন ধান (Aman Rice)',
    season: 'খরিফ-২ (Kharif-2)',
    sowing: 'জুন – আগস্ট',
    fertilizer: 'রোপণের ১৫ ও ৩৫ দিন পর',
    harvest: 'নভেম্বর – ডিসেম্বর',
    tip: 'বৃষ্টিনির্ভর চাষ হলেও খরা দেখা দিলে সম্পূরক সেচের ব্যবস্থা করুন।',
  },
];

const REMINDER_KEY = 'harvestia_crop_reminders_v1';

export default function CropCalendar() {
  const { user } = useAuth();
  const [cropSchedules, setCropSchedules] = useState<CropSchedule[]>(FALLBACK_CROP_SCHEDULES);
  const [selectedSeason, setSelectedSeason] = useState<string>('ALL');
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    try {
      const saved = localStorage.getItem(REMINDER_KEY);
      return saved ? (JSON.parse(saved) as Reminder[]) : [
        { id: 'rem-1', text: 'ধানের জমিতে প্রথম কিস্তি ইউরিয়া প্রয়োগ', date: '২০২৬-১২-১৫', done: false },
      ];
    } catch {
      return [];
    }
  });
  const [newReminder, setNewReminder] = useState('');
  const [newDate, setNewDate] = useState('');

  useEffect(() => {
    let active = true;
    void (supabase as any).from('crop_calendar_schedules').select('crop, season, sowing, fertilizer, harvest, tip').order('created_at', { ascending: true }).then(({ data, error }: any) => {
      if (active && !error && Array.isArray(data) && data.length > 0) setCropSchedules(data);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(REMINDER_KEY, JSON.stringify(reminders));
    } catch {
      // ignore storage errors
    }
  }, [reminders]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (supabase as any)
          .from('crop_reminders')
          .select('id, title, due_date, done')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data) && active) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setReminders(data.map((r: any) => ({
            id: r.id,
            text: r.title,
            date: r.due_date || 'নির্ধারিত নয়',
            done: Boolean(r.done),
          })));
        }
      } catch {
        // Fallback to localStorage
      }
    })();
    return () => { active = false; };
  }, [user?.id]);

  const filteredCrops =
    selectedSeason === 'ALL'
      ? cropSchedules
      : cropSchedules.filter((c) => c.season === selectedSeason);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminder.trim()) return;
    const tempId = `rem-${Date.now()}`;
    const dueDate = newDate || 'নির্ধারিত নয়';
    const text = newReminder.trim();
    setReminders([...reminders, { id: tempId, text, date: dueDate, done: false }]);
    setNewReminder('');
    setNewDate('');

    if (user?.id) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data } = await (supabase as any)
          .from('crop_reminders')
          .insert({ user_id: user.id, title: text, due_date: dueDate, done: false })
          .select('id')
          .single();
        if (data?.id) {
          setReminders((prev) => prev.map((r) => (r.id === tempId ? { ...r, id: data.id } : r)));
        }
      } catch {
        // keep local reminder
      }
    }
  };

  const toggleReminder = async (id: string) => {
    const target = reminders.find((r) => r.id === id);
    const nextDone = !target?.done;
    setReminders(reminders.map((r) => (r.id === id ? { ...r, done: nextDone } : r)));
    if (user?.id) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any).from('crop_reminders').update({ done: nextDone }).eq('id', id);
      } catch {
        // ignore
      }
    }
  };

  const deleteReminder = async (id: string) => {
    setReminders(reminders.filter((r) => r.id !== id));
    if (user?.id) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any).from('crop_reminders').delete().eq('id', id);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="container mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <CalendarDays className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">মৌসুমি ফসল ক্যালেন্ডার ও রিমাইন্ডার</h1>
          <p className="text-sm text-muted-foreground">
            কোন মৌসুমে কোন ফসল রোপণ, সার ও সেচ দেবেন তার সময়সূচি এবং ব্যক্তিগত রিমাইন্ডার
          </p>
        </div>
      </div>

      {/* Season Filter */}
      <div className="flex flex-wrap gap-2">
        {['ALL', ...Array.from(new Set(cropSchedules.map((crop) => crop.season)))].map((season) => (
          <Button
            key={season}
            size="sm"
            variant={selectedSeason === season ? 'default' : 'outline'}
            onClick={() => setSelectedSeason(season)}
          >
            {season === 'ALL' ? 'সব মৌসুম' : season}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Crop Schedules */}
        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
          {filteredCrops.map((item) => (
            <Card key={item.crop}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-1.5">
                    <Sprout className="h-4 w-4 text-primary" />
                    {item.crop}
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px]">
                    {item.season}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-foreground">রোপণ/বপন:</span>{' '}
                  <span className="text-muted-foreground">{item.sowing}</span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">সার প্রয়োগ:</span>{' '}
                  <span className="text-muted-foreground">{item.fertilizer}</span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">ফসল সংগ্রহ:</span>{' '}
                  <span className="text-muted-foreground">{item.harvest}</span>
                </div>
                <p className="rounded-md bg-muted/50 p-2 text-muted-foreground mt-2">{item.tip}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Personal Reminders */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              আমার কৃষি রিমাইন্ডার
            </CardTitle>
            <CardDescription className="text-xs">সেচ, সার বা স্প্রে করার তারিখ লিখে রাখুন</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addReminder} className="space-y-2">
              <Input
                placeholder="কাজের বিবরণ (যেমন: সেচ দেওয়া)"
                value={newReminder}
                onChange={(e) => setNewReminder(e.target.value)}
                className="h-9 text-sm"
              />
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="h-9 text-sm"
                />
                <Button type="submit" size="sm" disabled={!newReminder.trim()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {reminders.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">কোনো রিমাইন্ডার নেই</p>
              ) : (
                reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between gap-2 rounded-md border p-2.5 text-xs"
                  >
                    <label className="flex items-start gap-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={rem.done}
                        onChange={() => toggleReminder(rem.id)}
                        className="mt-0.5 accent-primary"
                      />
                      <div>
                        <div className={rem.done ? 'line-through text-muted-foreground' : 'font-medium'}>
                          {rem.text}
                        </div>
                        <div className="text-[11px] text-muted-foreground">{rem.date}</div>
                      </div>
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteReminder(rem.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
