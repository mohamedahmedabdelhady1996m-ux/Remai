import { useFonts } from 'expo-font';
import { Alexandria_200ExtraLight } from '@expo-google-fonts/alexandria/200ExtraLight';
import { Alexandria_300Light } from '@expo-google-fonts/alexandria/300Light';
import { Alexandria_400Regular } from '@expo-google-fonts/alexandria/400Regular';
import { Alexandria_500Medium } from '@expo-google-fonts/alexandria/500Medium';
import { Alexandria_700Bold } from '@expo-google-fonts/alexandria/700Bold';

export function useLetters() {
  const [loaded, failed] = useFonts({ Alexandria_200ExtraLight, Alexandria_300Light, Alexandria_400Regular, Alexandria_500Medium, Alexandria_700Bold });
  return loaded || !!failed;
}
