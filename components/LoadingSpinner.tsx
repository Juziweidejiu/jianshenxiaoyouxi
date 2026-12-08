'use client'

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Coins } from 'lucide-react';
import { Logo } from '@/components/Logo';

const SUBTEXT_KEYS = [
  'message1',
  'message2',
  'message3',
  'message4',
  'message5',
  'message6',
  'message7',
  'message8',
  'message9',
  'message10',
  'message11',
  'message12',
  'message13',
  'message14',
] as const;

const LoadingSpinner: React.FC = () => {
  const t = useTranslations('LoadingSpinner');
  const [subtextKey, setSubtextKey] = useState<(typeof SUBTEXT_KEYS)[number]>('message1');
  const [animatedDots, setAnimatedDots] = useState<string>('');

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * SUBTEXT_KEYS.length);
    setSubtextKey(SUBTEXT_KEYS[randomIndex]);

    const dotAnimationInterval = setInterval(() => {
      setAnimatedDots(prevDots => {
        if (prevDots.length >= 3) {
          return '';
        }
        return prevDots + '.';
      });
    }, 200); // Adjust timing as needed

    return () => clearInterval(dotAnimationInterval);
  }, []);

  const currentSubtext = t(subtextKey);


  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <div className="flex flex-col items-center space-y-4">
        <Coins className="h-12 w-12 animate-bounce text-yellow-500" />
        <Logo />
        {currentSubtext && (
          <p className="text-lg text-gray-600 dark:text-gray-400">
            {currentSubtext}{animatedDots}
          </p>
        )}
      </div>
    </div>
  );
};

export default LoadingSpinner;
