'use client'

import { useState } from 'react'
import { useLocale } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { SmilePlus } from 'lucide-react'
import data from '@emoji-mart/data'
import i18nDe from '@emoji-mart/data/i18n/de.json'
import i18nEn from '@emoji-mart/data/i18n/en.json'
import i18nEs from '@emoji-mart/data/i18n/es.json'
import i18nFr from '@emoji-mart/data/i18n/fr.json'
import i18nJa from '@emoji-mart/data/i18n/ja.json'
import i18nKo from '@emoji-mart/data/i18n/ko.json'
import i18nRu from '@emoji-mart/data/i18n/ru.json'
import i18nZh from '@emoji-mart/data/i18n/zh.json'
import Picker from '@emoji-mart/react'

type EmojiMartLocale = 'de' | 'en' | 'es' | 'fr' | 'ja' | 'ko' | 'ru' | 'zh'

const EMOJI_MART_I18N: Record<EmojiMartLocale, typeof i18nEn> = {
  de: i18nDe,
  en: i18nEn,
  es: i18nEs,
  fr: i18nFr,
  ja: i18nJa,
  ko: i18nKo,
  ru: i18nRu,
  zh: i18nZh,
}

function resolveEmojiMartLocale(locale: string): EmojiMartLocale {
  const base = locale.trim().toLowerCase().replace('_', '-').split('-')[0]
  if (base in EMOJI_MART_I18N) {
    return base as EmojiMartLocale
  }
  return 'en'
}

interface EmojiPickerButtonProps {
  onEmojiSelect: (emoji: string) => void
  inputIdToFocus?: string // Optional: ID of the input to focus after selection
}

export default function EmojiPickerButton({ onEmojiSelect, inputIdToFocus }: EmojiPickerButtonProps) {
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false)
  const locale = useLocale()
  const pickerLocale = resolveEmojiMartLocale(locale)

  return (
    <Popover modal={false} open={isEmojiPickerOpen} onOpenChange={setIsEmojiPickerOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8" // Consistent sizing
        >
          <SmilePlus className="h-4 w-4" /> {/* Consistent icon size */}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[300px] p-0"
        onCloseAutoFocus={(event) => {
          if (inputIdToFocus) {
            event.preventDefault();
            const input = document.getElementById(inputIdToFocus) as HTMLInputElement;
            input?.focus();
          }
        }}
      >
        <Picker
          key={pickerLocale}
          data={data}
          locale={pickerLocale}
          i18n={EMOJI_MART_I18N[pickerLocale]}
          onEmojiSelect={(emoji: { native: string }) => {
            onEmojiSelect(emoji.native);
            setIsEmojiPickerOpen(false);
            // Focus is handled by onCloseAutoFocus
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
