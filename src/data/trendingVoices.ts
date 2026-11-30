import aarushAudio from '../../samples/aarush.mp3';
import buntyAudio from '../../samples/bunty.mp3';
import monikaAudio from '../../samples/monika-sogam.mp3';
import nivaanAudio from '../../samples/nivaan.mp3';
import saaviAudio from '../../samples/saavi.mp3';
import shardulAudio from '../../samples/shardul-k.mp3';
import taraAudio from '../../samples/tara.mp3';
import virajAudio from '../../samples/viraj.mp3';
import type { TrendingVoiceSample } from '../types';

export const TRENDING_VOICES: TrendingVoiceSample[] = [
  {
    id: 'trending-viraj',
    name: 'Viraj',
    role: 'Dramatic & Epic',
    gender: 'Male',
    description:
      'Deep, suspenseful baritone built for thriller storytelling, mystery reels, and dramatic YouTube recaps.',
    audioUrl: virajAudio,
    filename: 'viraj.mp3',
    refText:
      'उसने सालों तक जो बात कभी नहीं कही, आख़िर आज वो बोल दी। और कमरे में बस ख़ामोशी रह गई, भारी और गहरी।',
    accentGradient: 'from-indigo-500/25 via-violet-500/20 to-cyan-500/20',
  },
  {
    id: 'trending-monika',
    name: 'Monika Sogam',
    role: 'Premium Commercial',
    gender: 'Female',
    description:
      'Broadcast-grade Hindi commercial female voice — viral across brand promos, ad films, and polished narrations.',
    audioUrl: monikaAudio,
    filename: 'monika-sogam.mp3',
    refText:
      'देशभर में सिर्फ़ एक हफ्ते में दो करोड़ बॉटल बिकीं। वजह पूछिए किसी से भी जिसने इस्तेमाल किया। फ्रेशलाइन अब हर घर की ज़रूरत है।',
    accentGradient: 'from-fuchsia-500/25 via-violet-500/20 to-indigo-500/20',
  },
  {
    id: 'trending-shardul',
    name: 'Shardul K',
    role: 'Mythology Storyteller',
    gender: 'Male',
    description:
      'Commanding, resonant mythological & devotional narrator ideal for epic Hindi stories and cultural reels.',
    audioUrl: shardulAudio,
    filename: 'shardul-k.mp3',
    refText:
      'हनुमान जी जब समुद्र पार करने के लिए उठे, तो उनके भीतर का विश्वास ही उनकी सबसे बड़ी शक्ति बन गया। क्योंकि ये शक्ति मन के भरोसे से आई थी।',
    accentGradient: 'from-amber-500/25 via-orange-500/20 to-violet-500/20',
  },
  {
    id: 'trending-tara',
    name: 'Tara',
    role: 'Romantic & Expressive',
    gender: 'Female',
    description:
      'Warm, playful, expressive female voice trending across romantic dialogue edits, character reels, and shorts.',
    audioUrl: taraAudio,
    filename: 'tara.mp3',
    refText:
      'अरे मेरे कुचू पुचू, इतना सीरियस क्यों हो? थोड़ा स्माइल करो ना। हाँ, बस ऐसा ही।',
    accentGradient: 'from-rose-500/25 via-pink-500/20 to-violet-500/20',
  },
  {
    id: 'trending-aarush',
    name: 'Aarush',
    role: 'Creator & Podcast',
    gender: 'Male',
    description:
      'Clear, encouraging, relatable Hindi creator tone — go-to voice for motivational Shorts and deep-dive podcasts.',
    audioUrl: aarushAudio,
    filename: 'aarush.mp3',
    refText:
      'सोचो, अगर कल अचानक तुम्हारा फोन बंद हो जाए, तो सबसे पहले तुम्हें कौन सा काम याद आएगा? वो भी बिना किसी नोटिफिकेशन के। बताओ ज़रा।',
    accentGradient: 'from-cyan-500/25 via-indigo-500/20 to-violet-500/20',
  },
  {
    id: 'trending-bunty',
    name: 'Bunty',
    role: 'Smart & Witty',
    gender: 'Male',
    description:
      'Energetic, witty friend & AI assistant delivery tailored for comedy skits, tech shorts, and punchy hooks.',
    audioUrl: buntyAudio,
    filename: 'bunty.mp3',
    refText:
      'बॉस, मीटिंग दस मिनट में है। आज स्नूज़ का ऑप्शन नहीं है। उठ जाओ, वरना आपकी जगह मैं ही प्रेज़ेंट बोल दूँगा। जल्दी करो!',
    accentGradient: 'from-emerald-500/25 via-cyan-500/20 to-indigo-500/20',
  },
  {
    id: 'trending-saavi',
    name: 'Saavi',
    role: 'Calm Explainer',
    gender: 'Female',
    description:
      'Poised, calm, persuasive female presenter ideal for fintech explainers, product walkthroughs, and clean promos.',
    audioUrl: saaviAudio,
    filename: 'saavi.mp3',
    refText:
      'तो अभी आपका जो प्लान है, उसमें हर महीने 300 जीबी डेटा मिलता है। हम उसी कीमत में 500 जीबी वाला अपग्रेड दिखा रहे हैं।',
    accentGradient: 'from-sky-500/25 via-indigo-500/20 to-cyan-500/20',
  },
  {
    id: 'trending-nivaan',
    name: 'Nivaan',
    role: 'Warm & Crisp',
    gender: 'Male',
    description:
      'Friendly, quick, studio-clear Hindi voice designed for customer stories, app demos, and crisp narration.',
    audioUrl: nivaanAudio,
    filename: 'nivaan.mp3',
    refText:
      'आपका ऑर्डर अभी थोड़ा लेट हो गया है, पर मैंने इसे प्रायोरिटी में डाल दिया है। अगले 48 घंटों में ये आपके पास पहुँच जाएगा।',
    accentGradient: 'from-blue-500/25 via-indigo-500/20 to-violet-500/20',
  },
];

export async function fetchTrendingSampleAsFile(
  sample: TrendingVoiceSample
): Promise<File> {
  const response = await fetch(sample.audioUrl);
  if (!response.ok) {
    throw new Error(`Could not load bundled sample audio for ${sample.name}.`);
  }
  const blob = await response.blob();
  return new File([blob], sample.filename, {
    type: blob.type || 'audio/mpeg',
  });
}
