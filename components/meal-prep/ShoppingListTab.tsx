'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import {
  Check, Coins, Package, Pencil, Plus, RotateCcw,
  ShoppingBag, ShoppingBasket, Store, Trash2,
} from 'lucide-react';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ShoppingCategory, ShoppingChannel, ShoppingItem } from '@/lib/types';

export interface ShoppingListTabProps {
  items: ShoppingItem[];
  isCycleRewarded: boolean;
  onToggleItem: (itemId: string) => void;
  onAddItem: (item: Omit<ShoppingItem, 'id' | 'checked'>) => void;
  onUpdateItem: (itemId: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => void;
  onDeleteItem: (itemId: string) => void;
  onStartNewRound: () => void;
}

const CHANNEL_ORDER: ShoppingChannel[] = ['jiajiayue', 'stall', 'jd', 'taobao'];

const CHANNEL_META: Record<
  ShoppingChannel,
  { labelKey: 'channelJiajiayue' | 'channelStall' | 'channelJd' | 'channelTaobao'; Icon: typeof Store }
> = {
  jiajiayue: { labelKey: 'channelJiajiayue', Icon: Store },
  stall: { labelKey: 'channelStall', Icon: ShoppingBasket },
  jd: { labelKey: 'channelJd', Icon: Package },
  taobao: { labelKey: 'channelTaobao', Icon: ShoppingBag },
};

export function ShoppingListTab({
  items, isCycleRewarded, onToggleItem, onAddItem, onUpdateItem, onDeleteItem, onStartNewRound,
}: ShoppingListTabProps) {
  const t = useTranslations('MealPrep');
  const [selectedChannel, setSelectedChannel] = useState<'all' | ShoppingChannel>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [confirmRoundOpen, setConfirmRoundOpen] = useState(false);

  const [name, setName] = useState('');
  const [spec, setSpec] = useState('');
  const [channel, setChannel] = useState<ShoppingChannel>('jiajiayue');
  const [category, setCategory] = useState<ShoppingCategory>('weekly');
  const [note, setNote] = useState('');

  const weeklyStats = useMemo(() => {
    const weeklyItems = items.filter((item) => item.category === 'weekly');
    const checked = weeklyItems.filter((item) => item.checked).length;
    const total = weeklyItems.length;
    return { checked, total, percent: total > 0 ? Math.round((checked / total) * 100) : 0 };
  }, [items]);

  const channelCounts = useMemo(() => {
    const counts: Record<'all' | ShoppingChannel, number> = {
      all: items.length, jiajiayue: 0, stall: 0, jd: 0, taobao: 0,
    };
    for (const item of items) counts[item.channel] += 1;
    return counts;
  }, [items]);

  const groupedChannels = useMemo(() => {
    const channels = selectedChannel === 'all' ? CHANNEL_ORDER : [selectedChannel];
    return channels
      .map((ch) => {
        const channelItems = items.filter((item) => item.channel === ch);
        return {
          channel: ch,
          items: channelItems,
          checkedCount: channelItems.filter((item) => item.checked).length,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [items, selectedChannel]);

  const openAddDialog = () => {
    setEditingItem(null);
    setName('');
    setSpec('');
    setChannel(selectedChannel === 'all' ? 'jiajiayue' : selectedChannel);
    setCategory('weekly');
    setNote('');
    setDialogOpen(true);
  };

  const openEditDialog = (item: ShoppingItem) => {
    setEditingItem(item);
    setName(item.name);
    setSpec(item.spec ?? '');
    setChannel(item.channel);
    setCategory(item.category);
    setNote(item.note ?? '');
    setDialogOpen(true);
  };

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const payload: Omit<ShoppingItem, 'id' | 'checked'> = {
      name: trimmedName,
      spec: spec.trim() || undefined,
      channel,
      category,
      note: note.trim() || undefined,
    };
    if (editingItem) onUpdateItem(editingItem.id, payload);
    else onAddItem(payload);
    setDialogOpen(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="text-base">{t('weeklyProgress')}</CardTitle>
              <p className="text-xs font-medium text-muted-foreground tabular-nums">
                {weeklyStats.checked} / {weeklyStats.total}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" className="h-8 gap-1 px-2.5 text-xs" onClick={openAddDialog}>
                <Plus className="h-3.5 w-3.5" />
                {t('addItem')}
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-8 gap-1 px-2.5 text-xs" onClick={() => setConfirmRoundOpen(true)}>
                <RotateCcw className="h-3.5 w-3.5" />
                {t('startNewRound')}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <Progress value={weeklyStats.percent} className="h-2.5" />
          <Badge
            variant="outline"
            className={
              isCycleRewarded
                ? 'gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'gap-1.5 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }
          >
            <Coins className="h-3.5 w-3.5 shrink-0" />
            <span>{isCycleRewarded ? t('rewardShoppingDone') : t('rewardShoppingHint')}</span>
          </Badge>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Button
          type="button" size="sm" variant={selectedChannel === 'all' ? 'default' : 'outline'}
          className="h-9 shrink-0 rounded-full px-3.5 text-xs" onClick={() => setSelectedChannel('all')}
        >
          {t('channelAll')} ({channelCounts.all})
        </Button>
        {CHANNEL_ORDER.map((ch) => {
          const { labelKey, Icon } = CHANNEL_META[ch];
          return (
            <Button
              key={ch} type="button" size="sm" variant={selectedChannel === ch ? 'default' : 'outline'}
              className="h-9 shrink-0 gap-1.5 rounded-full px-3.5 text-xs" onClick={() => setSelectedChannel(ch)}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t(labelKey)} ({channelCounts[ch]})</span>
            </Button>
          );
        })}
      </div>

      {groupedChannels.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">{t('emptyShopping')}</CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {groupedChannels.map(({ channel: ch, items: groupItems, checkedCount }) => {
            const { labelKey, Icon } = CHANNEL_META[ch];
            return (
              <Card key={ch}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 py-3">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Icon className="h-4 w-4 text-primary" />
                    <span>{t(labelKey)}</span>
                  </CardTitle>
                  <Badge variant="secondary" className="tabular-nums">{checkedCount}/{groupItems.length}</Badge>
                </CardHeader>
                <CardContent className="divide-y px-2 pb-2 pt-0">
                  {groupItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-1.5 py-1 first:pt-0 last:pb-0">
                      <button
                        type="button" onClick={() => onToggleItem(item.id)}
                        className="flex min-h-[48px] flex-1 items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-accent/40 active:bg-accent/70"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            item.checked ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40 bg-background'
                          }`}
                        >
                          {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`text-sm font-medium leading-snug ${item.checked ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                              {item.name}
                            </span>
                            <Badge
                              variant={item.category === 'weekly' ? 'default' : 'secondary'}
                              className={item.category === 'weekly' ? 'px-1.5 py-0 text-[11px]' : 'px-1.5 py-0 text-[11px] font-normal text-muted-foreground'}
                            >
                              {item.category === 'weekly' ? t('categoryWeekly') : t('categoryPantry')}
                            </Badge>
                          </div>
                          {(item.spec || item.note) && (
                            <p className="text-xs text-muted-foreground">{[item.spec, item.note].filter(Boolean).join(' · ')}</p>
                          )}
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center">
                        <Button
                          type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-foreground"
                          aria-label={t('editItem')} onClick={() => openEditDialog(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive"
                          aria-label={t('deleteItem')} onClick={() => onDeleteItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingItem ? t('editItem') : t('addItem')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="shopping-item-name" className="text-sm font-medium">{t('itemName')}</label>
              <Input id="shopping-item-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="shopping-item-spec" className="text-sm font-medium">{t('itemSpec')}</label>
              <Input id="shopping-item-spec" value={spec} onChange={(e) => setSpec(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t('itemChannel')}</label>
                <Select value={channel} onValueChange={(v) => setChannel(v as ShoppingChannel)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CHANNEL_ORDER.map((ch) => (
                      <SelectItem key={ch} value={ch}>{t(CHANNEL_META[ch].labelKey)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t('itemCategory')}</label>
                <Select value={category} onValueChange={(v) => setCategory(v as ShoppingCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">{t('categoryWeekly')}</SelectItem>
                    <SelectItem value="pantry">{t('categoryPantry')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="shopping-item-note" className="text-sm font-medium">{t('itemNote')}</label>
              <Input id="shopping-item-note" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t('cancel')}</Button>
              <Button type="submit" disabled={!name.trim()}>{t('save')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={confirmRoundOpen} onClose={() => setConfirmRoundOpen(false)}
        onConfirm={() => { onStartNewRound(); setConfirmRoundOpen(false); }}
        title={t('startNewRound')} message={t('startNewRoundConfirm')}
        confirmText={t('startNewRound')} cancelText={t('cancel')}
      />
    </div>
  );
}

export default ShoppingListTab;
