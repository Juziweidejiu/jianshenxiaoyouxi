import { loadMealPrepData } from '@/app/actions/data';
import MealPrepManager from '@/components/MealPrepManager';

export const dynamic = 'force-dynamic';

export default async function MealPrepPage() {
  const initialData = await loadMealPrepData();
  return <MealPrepManager initialData={initialData} />;
}
