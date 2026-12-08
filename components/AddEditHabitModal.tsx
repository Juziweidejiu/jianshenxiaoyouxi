'use client'

import { useMemo, useState } from 'react'
import { RRule } from 'rrule'
import { useAtom } from 'jotai'
import { useLocale, useTranslations } from 'next-intl'
import { settingsAtom, usersAtom, currentUserAtom } from '@/lib/atoms'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Zap, Brush } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Habit, ParsedFrequencyResult } from '@/lib/types'
import EmojiPickerButton from './EmojiPickerButton'
import ModalOverlay from './ModalOverlay' // Import the new component
import DrawingModal from './DrawingModal'
import DrawingDisplay from './DrawingDisplay'
import { RecurrenceBuilder } from './RecurrenceBuilder'
import { convertHumanReadableFrequencyToMachineReadable, d2t, getNow, getUnsupportedRRuleReason, serializeRRule, t2d } from '@/lib/utils'
import { DUE_MAP, INITIAL_DUE, INITIAL_RECURRENCE_RULE, QUICK_DUE_OPTIONS, MAX_COIN_LIMIT } from '@/lib/constants'
import { getLuxonLocale, mapFrequencyErrorKey } from '@/lib/i18n/locale-format'
import { normalizeLocalizedRecurrenceInput, parseLocalizedDueDate } from '@/lib/i18n/recurrence-model'
import { DateTime } from 'luxon'

function parseAndValidateRecurringRule(
  rawInput: string,
  timezone: string,
  locale: string
): ParsedFrequencyResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { result: null, message: 'Recurrence rule cannot be empty' };
  }

  const normalized = normalizeLocalizedRecurrenceInput(trimmed, locale);
  if (/(?:^|\n)(?:RRULE:)?FREQ=/i.test(normalized)) {
    let rrule: RRule | null = null;
    try {
      rrule = RRule.fromString(normalized);
      if (rrule.origOptions.freq == null) {
        rrule = null;
      }
    } catch {
      rrule = null;
    }
    if (!rrule) {
      return { result: null, message: 'Invalid recurrence rule.' };
    }
    const unsupportedReason = getUnsupportedRRuleReason(rrule);
    if (unsupportedReason) {
      return { result: rrule, message: unsupportedReason };
    }
    const opts = rrule.origOptions;
    if (opts.count != null && (!Number.isInteger(opts.count) || opts.count < 1)) {
      return { result: null, message: 'Count must be at least 1' };
    }
    if (opts.freq === RRule.WEEKLY && (!opts.byweekday || (Array.isArray(opts.byweekday) && opts.byweekday.length === 0))) {
      return { result: null, message: 'Please specify day(s) of the week (e.g., "every week on Mon, Wed").' };
    }
    if (
      opts.freq === RRule.MONTHLY &&
      (!opts.bymonthday || (Array.isArray(opts.bymonthday) && opts.bymonthday.length === 0)) &&
      (!opts.bysetpos || (Array.isArray(opts.bysetpos) && opts.bysetpos.length === 0)) &&
      (!opts.byweekday || (Array.isArray(opts.byweekday) && opts.byweekday.length === 0))
    ) {
      return { result: null, message: 'Please specify day of the month (e.g., "every month on the 15th") or position (e.g., "every month on the last Friday").' };
    }
    return { result: rrule, message: null };
  }

  return convertHumanReadableFrequencyToMachineReadable({
    text: normalized,
    timezone,
    isRecurring: true,
  });
}

function parseTaskDueInput(
  rawInput: string,
  timezone: string,
  locale: string
): ParsedFrequencyResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { result: null, message: 'Due date is required' };
  }

  const expanded = DUE_MAP[trimmed] ?? trimmed;
  const now = getNow({ timezone });
  const refDate = new Date(now.year, now.month - 1, now.day, now.hour, now.minute, now.second);
  const parsedDate = parseLocalizedDueDate(expanded, locale, refDate);
  if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
    const dt = DateTime.fromObject(
      {
        year: parsedDate.getFullYear(),
        month: parsedDate.getMonth() + 1,
        day: parsedDate.getDate(),
        hour: parsedDate.getHours(),
        minute: parsedDate.getMinutes(),
        second: parsedDate.getSeconds(),
      },
      { zone: timezone }
    );
    if (dt.isValid) {
      return { result: dt, message: null };
    }
  }

  return convertHumanReadableFrequencyToMachineReadable({
    text: expanded,
    timezone,
    isRecurring: false,
  });
}


interface AddEditHabitModalProps {
  onClose: () => void
  onSave: (habit: Omit<Habit, 'id'>) => Promise<void>
  habit?: Habit | null
  isTask: boolean
}

export default function AddEditHabitModal({ onClose, onSave, habit, isTask }: AddEditHabitModalProps) {
  const t = useTranslations('AddEditHabitModal');
  const tFreq = useTranslations('Frequency');
  const locale = useLocale();
  const [settings] = useAtom(settingsAtom)
  const [name, setName] = useState(habit?.name || '')
  const [description, setDescription] = useState(habit?.description || '')
  const [coinReward, setCoinReward] = useState(habit?.coinReward || 1)
  const [targetCompletions, setTargetCompletions] = useState(habit?.targetCompletions || 1)
  const isRecurRule = !isTask
  const initialRuleText = useMemo(() => {
    if (!habit?.frequency) {
      return isRecurRule ? INITIAL_RECURRENCE_RULE : INITIAL_DUE;
    }
    if (isRecurRule) {
      return habit.frequency;
    }
    const parsedTaskDate = t2d({ timestamp: habit.frequency, timezone: settings.system.timezone });
    return parsedTaskDate.isValid ? (parsedTaskDate.toISODate() || INITIAL_DUE) : INITIAL_DUE;
  }, [habit?.frequency, isRecurRule, settings.system.timezone]);
  const [ruleText, setRuleText] = useState<string>(initialRuleText)
  const [currentUser] = useAtom(currentUserAtom)
  const [isQuickDatesOpen, setIsQuickDatesOpen] = useState(false)
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>((habit?.userIds || []).filter(id => id !== currentUser?.id))
  const [usersData] = useAtom(usersAtom)
  const users = usersData.users
  const [drawing, setDrawing] = useState<string>(habit?.drawing || '')
  const [isDrawingModalOpen, setIsDrawingModalOpen] = useState(false)

  const parsedFrequency = useMemo<ParsedFrequencyResult>(() => {
    return isRecurRule
      ? parseAndValidateRecurringRule(ruleText, settings.system.timezone, locale)
      : parseTaskDueInput(ruleText, settings.system.timezone, locale);
  }, [isRecurRule, locale, ruleText, settings.system.timezone]);

  const errorMessage = parsedFrequency.message;

  function getFrequencyUpdate() {
    if (ruleText === initialRuleText && habit?.frequency) {
      // If text hasn't changed and original frequency exists, return it
      return habit.frequency;
    }

    if (parsedFrequency.result) {
      return isRecurRule
        ? serializeRRule(parsedFrequency.result as RRule)
        : d2t({
          dateTime: parsedFrequency.result as DateTime,
          timezone: settings.system.timezone
        });
    } else {
      return 'invalid';
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      name,
      description,
      coinReward,
      targetCompletions: targetCompletions > 1 ? targetCompletions : undefined,
      completions: habit?.completions || [],
      frequency: getFrequencyUpdate(),
      userIds: selectedUserIds.length > 0 ? selectedUserIds.concat(currentUser?.id || []) : (currentUser && [currentUser.id]),
      drawing: drawing && drawing !== '[]' ? drawing : undefined
    })
  }

  return (
    <>
      <ModalOverlay />
      <Dialog open={true} onOpenChange={(open) => {
        if (!open && !isDrawingModalOpen) {
          onClose()
        }
      }} modal={false}>
        <DialogContent className="sm:max-w-[580px] max-h-[90vh] overflow-y-auto"> {/* DialogContent from shadcn/ui is typically z-50, ModalOverlay is z-40 */}
          <DialogHeader>
            <DialogTitle>
              {habit
                ? t(isTask ? 'editTaskTitle' : 'editHabitTitle')
                : t(isTask ? 'addNewTaskTitle' : 'addNewHabitTitle')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  {t('nameLabel')}
                </Label>
                <div className='flex col-span-3 gap-2'>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <EmojiPickerButton
                    inputIdToFocus="name"
                    onEmojiSelect={(emoji) => {
                      setName(prev => {
                        const space = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
                        return `${prev}${space}${emoji}`;
                      })
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">
                  {t('descriptionLabel')}
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="recurrence" className="text-right pt-2">
                  {t('whenLabel')}
                </Label>
                {isRecurRule ? (
                  <div className="col-span-3 space-y-2">
                    <RecurrenceBuilder value={ruleText} onChange={setRuleText} />
                    {errorMessage && (
                      <p className="text-destructive text-xs mt-1">
                        {tFreq(mapFrequencyErrorKey(errorMessage))}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {/* date input (task) */}
                    <div className="col-span-3 space-y-2">
                      <div className="flex gap-2">
                        <Input
                          id="recurrence"
                          value={ruleText}
                          onChange={(e) => setRuleText(e.target.value)}
                          required
                        />
                        <Popover open={isQuickDatesOpen} onOpenChange={setIsQuickDatesOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <Zap className="h-4 w-4" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="p-3 w-[280px] max-h-[40vh] overflow-y-auto" align="start">
                            <div className="space-y-1">
                              <div className="grid grid-cols-2 gap-2">
                                {QUICK_DUE_OPTIONS.map((date) => (
                                  <Button
                                    key={date.value}
                                    type="button"
                                    variant="outline"
                                    className="justify-start h-9 px-3 hover:bg-primary hover:text-primary-foreground transition-colors"
                                    onClick={() => {
                                      setRuleText(date.value);
                                      setIsQuickDatesOpen(false);
                                    }}
                                  >
                                    {tFreq(date.labelKey)}
                                  </Button>
                                ))}
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                    <div className="col-start-2 col-span-3 text-sm">
                      {parsedFrequency.result && !errorMessage && (
                        <span className="text-muted-foreground">
                          {(parsedFrequency.result as DateTime)
                            .setLocale(getLuxonLocale(locale))
                            .toLocaleString(DateTime.DATE_MED_WITH_WEEKDAY)}
                        </span>
                      )}
                      {errorMessage && (
                        <p className="text-destructive text-xs mt-1">
                          {tFreq(mapFrequencyErrorKey(errorMessage))}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <div className="flex items-center gap-2 justify-end">
                  <Label htmlFor="targetCompletions">
                    {t('completeLabel')}
                  </Label>
                </div>
                <div className="col-span-3">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center border rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setTargetCompletions(prev => Math.max(1, prev - 1))}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
                      >
                        -
                      </button>
                      <Input
                        id="targetCompletions"
                        type="number"
                        value={targetCompletions}
                        onChange={(e) => {
                          const value = parseInt(e.target.value)
                          setTargetCompletions(isNaN(value) ? 1 : Math.max(1, value))
                        }}
                        min={1}
                        max={10}
                        className="w-20 text-center border-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => setTargetCompletions(prev => Math.min(10, prev + 1))}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {t('timesSuffix')}
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <div className="flex items-center gap-2 justify-end">
                  <Label htmlFor="coinReward">
                    {t('rewardLabel')}
                  </Label>
                </div>
                <div className="col-span-3">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center border rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setCoinReward(prev => Math.max(0, prev - 1))}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
                      >
                        -
                      </button>
                      <Input
                        id="coinReward"
                        type="number"
                        value={coinReward}
                        onChange={(e) => {
                          const value = parseInt(e.target.value === "" ? "0" : e.target.value)
                          setCoinReward(Math.min(value, MAX_COIN_LIMIT))
                        }}
                        min={0}
                        max={MAX_COIN_LIMIT}
                        required
                        className="w-20 text-center border-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => setCoinReward(prev => Math.min(prev + 1, MAX_COIN_LIMIT))}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {t('coinsSuffix')}
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">
                  {t('drawingLabel')}
                </Label>
                <div className="col-span-3">
                  <div className="flex gap-4 items-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setIsDrawingModalOpen(true)
                      }}
                      className="flex-1 justify-start"
                    >
                      <Brush className="h-4 w-4 mr-2" />
                      {drawing ? t('editDrawing') : t('addDrawing')}
                    </Button>
                    {drawing && (
                      <div className="flex-shrink-0">
                        <DrawingDisplay
                          drawingData={drawing}
                          width={80}
                          height={53}
                          className=""
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {users && users.length > 1 && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <div className="flex items-center justify-end gap-2">
                    <Label htmlFor="sharing-toggle">{t('shareLabel')}</Label>
                  </div>
                  <div className="col-span-3">
                    <div className="flex flex-wrap gap-2">
                      {users.filter((u) => u.id !== currentUser?.id).map(user => (
                        <Avatar
                          key={user.id}
                          className={`h-8 w-8 border-2 cursor-pointer
                          ${selectedUserIds.includes(user.id)
                              ? 'border-primary'
                              : 'border-muted'
                            }`}
                          title={user.username}
                          onClick={() => {
                            setSelectedUserIds(prev =>
                              prev.includes(user.id)
                                ? prev.filter(id => id !== user.id)
                                : [...prev, user.id]
                            )
                          }}
                        >
                          <AvatarImage src={user?.avatarPath && `/api/avatars/${user.avatarPath.split('/').pop()}` || ""} />
                          <AvatarFallback>{user.username[0]}</AvatarFallback>
                        </Avatar>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="submit" disabled={!!errorMessage}>
                {habit
                  ? t('saveChangesButton')
                  : t(isTask ? 'addTaskButton' : 'addHabitButton')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <DrawingModal
        isOpen={isDrawingModalOpen}
        onClose={() => setIsDrawingModalOpen(false)}
        onSave={(drawingData) => setDrawing(drawingData)}
        initialDrawing={drawing}
        title={name}
      />
    </>
  )
}

