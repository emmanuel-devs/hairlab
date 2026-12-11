import React, { useMemo, useState } from 'react';
import {
  SafeAreaView, View, Text, ScrollView, Pressable, Image, StyleSheet,
  Alert, ActivityIndicator, Switch,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import {
  analyzePhoto, getRecommendations, tryOnHairstyle, HairlabApiError,
  type RecommendationPreferences, type StyleRecommendation, type AnalysisResponse,
} from './mobile/src/services/hairlabApi';

type Tab = 'Home' | 'Explore' | 'Try-on' | 'Saved' | 'Profile';
type Audience = 'all' | 'men' | 'women';
type Length = 'short' | 'medium' | 'long';
type Maintenance = 'low' | 'medium' | 'high';

const palette = { ink: '#17191B', ivory: '#F5F1E9', gold: '#C5A878', muted: '#827D75', panel: '#ECE7DE', line: '#E5DED3', white: '#FFFFFF' };
const goalsList = [
  { id: 'natural', label: 'Natural texture' },
  { id: 'protective', label: 'Protective styles' },
  { id: 'volume', label: 'More volume' },
  { id: 'clean', label: 'Clean / neat finish' },
  { id: 'braids', label: 'Braids' },
  { id: 'waves', label: 'Waves' },
  { id: 'locs', label: 'Locs' },
  { id: 'taper', label: 'Taper / fade' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('Home');
  const [photo, setPhoto] = useState<string | null>(null);
  const [audience, setAudience] = useState<Audience>('all');
  const [length, setLength] = useState<Length | ''>('');
  const [maintenance, setMaintenance] = useState<Maintenance | ''>('');
  const [goals, setGoals] = useState<string[]>(['natural']);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [recommendations, setRecommendations] = useState<StyleRecommendation[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [tryOnResult, setTryOnResult] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);

  const preferences: RecommendationPreferences = useMemo(() => ({
    audience, preferredLength: length || undefined,
    maintenance: maintenance || undefined, goals,
  }), [audience, length, maintenance, goals]);

  const choosePhoto = async (camera = false) => {
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow access to select or take a portrait.');
        return;
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.9 });
      if (!result.canceled && result.assets[0]) {
        setPhoto(result.assets[0].uri);
        setAnalysis(null);
        setTryOnResult(null);
        setSelectedStyle(null);
        setError('');
        setTab('Try-on');
      }
    } catch {
      Alert.alert('Unable to open photos', 'Please try again.');
    }
  };

  const toggleGoal = (goal: string) => setGoals(current =>
    current.includes(goal) ? current.filter(item => item !== goal) : [...current, goal],
  );

  const runRecommendations = async () => {
    setLoading(true); setError('');
    try {
      const response = await getRecommendations(preferences);
      setRecommendations(response.recommendations);
    } catch (err) {
      setError(err instanceof HairlabApiError ? err.message : 'Could not load recommendations. Check your API connection.');
    } finally { setLoading(false); }
  };

  const runAnalysis = async () => {
    if (!photo) { await choosePhoto(); return; }
    if (!consent) {
      setError('Please switch on photo-processing consent before analysis.');
      return;
    }
    setLoading(true); setError(''); setAnalysis(null);
    try {
      const response = await analyzePhoto(photo, consent, preferences);
      setAnalysis(response);
      setRecommendations(response.recommendations);
    } catch (err) {
      setError(err instanceof HairlabApiError ? err.message : 'Analysis failed. Check that the HAIRLAB API is running and configured.');
    } finally { setLoading(false); }
  };

  const runTryOn = async (style: StyleRecommendation) => {
    if (!photo) {
      setError('Choose a portrait before generating a hairstyle preview.');
      setTab('Try-on');
      return;
    }
    if (!consent) {
      setError('Please enable photo-processing consent before generating a preview.');
      setTab('Try-on');
      return;
    }
    setTryOnLoading(true);
    setError('');
    setTryOnResult(null);
    setSelectedStyle(style.hairstyle_id);
    try {
      const response = await tryOnHairstyle(photo, style.hairstyle_id, consent);
      if (response.result_image_url) setTryOnResult(response.result_image_url);
      else setError('The preview service returned no image. Please try another style.');
    } catch (err) {
      setError(err instanceof HairlabApiError ? err.message : 'The hairstyle preview could not be generated.');
    } finally {
      setTryOnLoading(false);
    }
  };

  const toggleSave = (id: string) => setSaved(current =>
    current.includes(id) ? current.filter(value => value !== id) : [...current, id],
  );

  const header = (eyebrow: string, title: string, subtitle: string) => (
    <View style={s.header}>
      <Text style={s.eyebrow}>{eyebrow}</Text>
      <Text style={s.pageTitle}>{title}</Text>
      <Text style={s.subtitle}>{subtitle}</Text>
    </View>
  );

  const button = (label: string, onPress: () => void, secondary = false) => (
    <Pressable onPress={onPress} style={[s.button, secondary && s.buttonSecondary]}>
      <Text style={[s.buttonText, secondary && s.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );

  const recommendationCard = (item: StyleRecommendation) => (
    <View key={item.hairstyle_id} style={s.recommendCard}>
      <View style={s.recommendTop}>
        <View style={s.recommendNumber}><Text style={s.recommendNumberText}>✳</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.lookName}>{item.name}</Text>
          <Text style={s.lookDetail}>Maintenance: {item.maintenance ?? 'Personalised'}</Text>
        </View>
        <Pressable onPress={() => toggleSave(item.hairstyle_id)} style={s.saveButton}>
          <Text style={s.saveText}>{saved.includes(item.hairstyle_id) ? '♥' : '♡'}</Text>
        </Pressable>
      </View>
      <Text style={s.recommendReason}>{item.reason}</Text>
      <Pressable onPress={() => runTryOn(item)} style={s.tryStyleButton} disabled={tryOnLoading}>
        <Text style={s.tryStyleText}>{tryOnLoading && selectedStyle === item.hairstyle_id ? 'GENERATING PREVIEW…' : 'TRY THIS HAIRSTYLE  ↗'}</Text>
      </Pressable>
    </View>
  );

  const preferenceControls = () => (
    <View style={s.panel}>
      <Text style={s.sectionTitle}>Your style preferences</Text>
      <Text style={s.fieldLabel}>SHOW ME STYLES FOR</Text>
      <View style={s.optionRow}>
        {(['all', 'men', 'women'] as Audience[]).map(value => (
          <Pressable key={value} onPress={() => setAudience(value)} style={[s.option, audience === value && s.optionActive]}>
            <Text style={[s.optionText, audience === value && s.optionTextActive]}>{value === 'all' ? 'Everyone' : value === 'men' ? 'Men' : 'Women'}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.fieldLabel}>PREFERRED HAIR LENGTH</Text>
      <View style={s.optionRow}>
        {(['short', 'medium', 'long'] as Length[]).map(value => (
          <Pressable key={value} onPress={() => setLength(current => current === value ? '' : value)} style={[s.option, length === value && s.optionActive]}>
            <Text style={[s.optionText, length === value && s.optionTextActive]}>{value[0].toUpperCase() + value.slice(1)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.fieldLabel}>MAINTENANCE PREFERENCE</Text>
      <View style={s.optionRow}>
        {(['low', 'medium', 'high'] as Maintenance[]).map(value => (
          <Pressable key={value} onPress={() => setMaintenance(current => current === value ? '' : value)} style={[s.option, maintenance === value && s.optionActive]}>
            <Text style={[s.optionText, maintenance === value && s.optionTextActive]}>{value[0].toUpperCase() + value.slice(1)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.fieldLabel}>WHAT ARE YOU DRAWN TO?</Text>
      <View style={s.goalGrid}>
        {goalsList.map(goal => (
          <Pressable key={goal.id} onPress={() => toggleGoal(goal.id)} style={[s.goalChip, goals.includes(goal.id) && s.goalChipActive]}>
            <Text style={[s.goalText, goals.includes(goal.id) && s.goalTextActive]}>{goal.label}</Text>
          </Pressable>
        ))}
      </View>
      {button('GET MY STYLE RECOMMENDATIONS', runRecommendations)}
      {loading && <ActivityIndicator style={{ marginTop: 12 }} color={palette.gold} />}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );

  const home = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('YOUR PERSONAL STYLE STUDIO', 'A better hair day starts here.', 'Find styles that work with your features, texture and goals.')}
      <Pressable style={s.hero} onPress={() => setTab('Try-on')}>
        <Text style={s.heroEyebrow}>THE HAIRLAB CONSULTATION</Text>
        <Text style={s.heroTitle}>Your face. Your hair. A whole new perspective.</Text>
        <Text style={s.heroBody}>Get personalised recommendations and preview your next look.</Text>
        <Text style={s.heroLink}>START YOUR ANALYSIS  ↗</Text>
        <Text style={s.heroMark}>H</Text>
      </Pressable>
      <View style={s.quickRow}>
        <Pressable style={s.quickTile} onPress={() => choosePhoto()}><Text style={s.eyebrow}>01</Text><Text style={s.quickTitle}>Upload a photo</Text><Text style={s.lookDetail}>Start with a clear selfie.</Text></Pressable>
        <Pressable style={s.quickTile} onPress={() => setTab('Explore')}><Text style={s.eyebrow}>02</Text><Text style={s.quickTitle}>Explore styles</Text><Text style={s.lookDetail}>Find your next direction.</Text></Pressable>
      </View>
      {preferenceControls()}
    </ScrollView>
  );

  const explore = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('THE STYLE EDIT', 'Find your next look.', 'Browse a growing catalogue of cuts, natural styles and protective looks.')}
      {preferenceControls()}
      <Text style={s.sectionTitle}>Your recommendations</Text>
      {recommendations.map(recommendationCard)}
      {!recommendations.length && <Text style={s.disclaimer}>Set your preferences and tap “Get my style recommendations”.</Text>}
    </ScrollView>
  );

  const tryOn = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('THE PERSONAL STYLE CONSULTATION', 'Let’s understand your look.', 'Choose a clear portrait and tell us what styles you want to explore.')}
      <Pressable style={s.photoFrame} onPress={() => choosePhoto()}>
        {photo ? <Image source={{ uri: photo }} style={s.photo} /> :
          <View style={s.photoPlaceholder}><Text style={s.plus}>＋</Text><Text style={s.quickTitle}>Add your photo</Text><Text style={s.lookDetail}>Use a front-facing portrait with your full face visible and good lighting.</Text></View>}
      </Pressable>
      <View style={s.buttonRow}>
        <View style={s.flex}>{button('CHOOSE PHOTO', () => choosePhoto())}</View>
        <View style={s.flex}>{button('TAKE SELFIE', () => choosePhoto(true), true)}</View>
      </View>
      {preferenceControls()}
      <View style={s.consentBox}>
        <View style={{ flex: 1 }}>
          <Text style={s.lookName}>Allow photo processing</Text>
          <Text style={s.lookDetail}>Your portrait may be sent to HAIRLAB and its configured image-generation provider for face analysis or hairstyle transformation. HAIRLAB does not save the upload, but the provider's own processing and retention terms also apply.</Text>
        </View>
        <Switch value={consent} onValueChange={setConsent} trackColor={{ false: '#C9C2B7', true: palette.gold }} />
      </View>
      {button(loading ? 'ANALYSING YOUR PHOTO…' : 'ANALYSE MY PHOTO', runAnalysis)}
      {loading && <ActivityIndicator style={{ marginTop: 14 }} color={palette.gold} />}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {tryOnLoading && <ActivityIndicator style={{ marginTop: 14 }} color={palette.gold} />}
      {tryOnResult && (
        <View style={s.resultPanel}>
          <Text style={s.eyebrow}>YOUR VIRTUAL HAIRSTYLE PREVIEW</Text>
          <Text style={s.resultTitle}>Your new look</Text>
          <Image source={{ uri: tryOnResult }} style={s.tryOnImage} />
          <Text style={s.disclaimer}>AI-generated preview. Small differences from your original features may occur; this is a styling visualisation, not a guaranteed salon result.</Text>
          <Pressable onPress={() => setTryOnResult(null)} style={s.tryStyleButton}>
            <Text style={s.tryStyleText}>CLEAR PREVIEW</Text>
          </Pressable>
        </View>
      )}
      {analysis && (
        <View style={s.resultPanel}>
          <Text style={s.eyebrow}>YOUR FACE-PROPORTION ESTIMATE</Text>
          <Text style={s.resultTitle}>{analysis.estimates.face_shape ?? 'Not determined'}</Text>
          <Text style={s.lookDetail}>{analysis.estimates.explanation ?? 'No explanation available.'}</Text>
          <Text style={s.confidence}>ESTIMATE CONFIDENCE: {Math.round(analysis.estimates.confidence * 100)}%</Text>
          <Text style={s.disclaimer}>{analysis.notice}</Text>
          <Text style={s.sectionTitle}>Styles to explore</Text>
          {analysis.recommendations.map(recommendationCard)}
        </View>
      )}
      <Text style={s.disclaimer}>This feature estimates broad visible proportions. It does not identify you, diagnose anything, or determine which hairstyles you are allowed to wear. Hair texture and length are not yet automatically analysed.</Text>
    </ScrollView>
  );

  const savedScreen = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('YOUR COLLECTION', 'Looks worth keeping.', 'Save styles you want to revisit or show your stylist.')}
      {recommendations.filter(item => saved.includes(item.hairstyle_id)).map(recommendationCard)}
      {!saved.length && <Text style={s.disclaimer}>Save a recommendation using the heart icon to build your collection.</Text>}
    </ScrollView>
  );

  const profile = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('YOUR HAIR JOURNEY', 'A little more you.', 'Your preferences and privacy, in one place.')}
      <View style={s.panel}>
        <Text style={s.sectionTitle}>Photo privacy</Text>
        <Text style={s.lookDetail}>The current analysis endpoint processes the uploaded image in memory and does not persist it. Production storage, account deletion and retention controls must be completed before launch.</Text>
      </View>
    </ScrollView>
  );

  const screens: Record<Tab, () => React.ReactNode> = { Home: home, Explore: explore, 'Try-on': tryOn, Saved: savedScreen, Profile: profile };
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" backgroundColor={palette.ivory} />
      <View style={s.topBar}><Text style={s.wordmark}>HAIRLAB<Text style={{ color: palette.gold }}>.</Text></Text><Text style={s.topMeta}>PERSONAL STYLE, REIMAGINED</Text></View>
      <View style={s.screen}>{screens[tab]()}</View>
      <View style={s.nav}>{(['Home', 'Explore', 'Try-on', 'Saved', 'Profile'] as Tab[]).map((item, index) => (
        <Pressable key={item} onPress={() => setTab(item)} style={s.navItem}>
          <Text style={[s.navIcon, tab === item && s.navActive]}>{['⌂', '◫', '✳', '♡', '○'][index]}</Text>
          <Text style={[s.navLabel, tab === item && s.navActive]}>{item}</Text>
        </Pressable>
      ))}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ivory },
  topBar: { height: 58, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: palette.line },
  wordmark: { fontSize: 19, fontWeight: '800', letterSpacing: 3, color: palette.ink },
  topMeta: { fontSize: 8, letterSpacing: 1.4, color: palette.muted },
  screen: { flex: 1 },
  content: { paddingHorizontal: 22, paddingTop: 27, paddingBottom: 34 },
  header: { marginBottom: 24 },
  eyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 1.8, color: '#9A8058', marginBottom: 10 },
  pageTitle: { fontSize: 34, lineHeight: 39, fontWeight: '500', letterSpacing: -1, color: palette.ink },
  subtitle: { fontSize: 13, lineHeight: 20, color: palette.muted, marginTop: 10, maxWidth: 310 },
  hero: { backgroundColor: palette.ink, minHeight: 260, padding: 22, marginBottom: 25, justifyContent: 'center', overflow: 'hidden' },
  heroEyebrow: { color: palette.gold, fontSize: 8, letterSpacing: 1.6, fontWeight: '700' },
  heroTitle: { color: palette.ivory, fontSize: 29, lineHeight: 35, maxWidth: 270, marginTop: 28, fontWeight: '500' },
  heroBody: { color: '#C5C0B8', fontSize: 12, lineHeight: 18, maxWidth: 245, marginTop: 10 },
  heroLink: { color: palette.ivory, fontSize: 9, letterSpacing: 1.2, fontWeight: '700', marginTop: 25 },
  heroMark: { position: 'absolute', right: -8, bottom: -65, fontSize: 190, color: '#292D2E', fontWeight: '200' },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  quickTile: { flex: 1, backgroundColor: palette.panel, padding: 15, minHeight: 112 },
  quickTitle: { fontSize: 15, color: palette.ink, fontWeight: '600', marginTop: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: palette.ink, marginBottom: 14, marginTop: 7 },
  lookName: { fontSize: 15, color: palette.ink, fontWeight: '600' },
  lookDetail: { fontSize: 10, color: palette.muted, marginTop: 5, lineHeight: 16 },
  panel: { backgroundColor: palette.panel, padding: 16, marginBottom: 18 },
  fieldLabel: { fontSize: 8, letterSpacing: 1.3, color: palette.muted, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  optionRow: { flexDirection: 'row', gap: 7 },
  option: { borderWidth: 1, borderColor: '#D5CDBF', paddingVertical: 9, paddingHorizontal: 11, flex: 1, alignItems: 'center' },
  optionActive: { backgroundColor: palette.ink, borderColor: palette.ink },
  optionText: { fontSize: 10, color: palette.ink },
  optionTextActive: { color: palette.ivory },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  goalChip: { borderWidth: 1, borderColor: '#D5CDBF', paddingVertical: 8, paddingHorizontal: 10 },
  goalChipActive: { backgroundColor: '#D8C9AE', borderColor: '#B59A6E' },
  goalText: { fontSize: 9, color: palette.ink },
  goalTextActive: { fontWeight: '700' },
  button: { backgroundColor: palette.ink, minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 14 },
  buttonSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: palette.ink },
  buttonText: { fontSize: 9, letterSpacing: 1, fontWeight: '700', color: palette.ivory },
  buttonTextSecondary: { color: palette.ink },
  photoFrame: { height: 300, backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoPlaceholder: { alignItems: 'center', padding: 30 },
  plus: { fontSize: 36, color: '#A58D68' },
  buttonRow: { flexDirection: 'row', gap: 9, marginBottom: 20 },
  flex: { flex: 1 },
  consentBox: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, backgroundColor: palette.panel, marginTop: 12 },
  error: { color: '#A23C32', fontSize: 11, lineHeight: 17, marginTop: 12 },
  resultPanel: { backgroundColor: palette.white, padding: 16, marginTop: 20 },
  resultTitle: { fontSize: 27, color: palette.ink, fontWeight: '600', textTransform: 'capitalize' },
  confidence: { fontSize: 8, letterSpacing: 1.2, color: '#9A8058', fontWeight: '700', marginTop: 13 },
  disclaimer: { fontSize: 9, lineHeight: 15, color: '#999187', marginTop: 16 },
  recommendCard: { backgroundColor: palette.white, padding: 14, marginBottom: 10 },
  recommendTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recommendNumber: { width: 35, height: 35, backgroundColor: palette.panel, alignItems: 'center', justifyContent: 'center' },
  recommendNumberText: { color: '#9A8058', fontSize: 17 },
  recommendReason: { fontSize: 10, color: palette.muted, lineHeight: 16, marginTop: 10 },
  tryStyleButton: { borderTopWidth: 1, borderTopColor: palette.line, marginTop: 12, paddingTop: 11, alignItems: 'flex-start' },
  tryStyleText: { fontSize: 9, letterSpacing: 1, color: '#9A8058', fontWeight: '800' },
  tryOnImage: { width: '100%', height: 390, resizeMode: 'contain', backgroundColor: palette.panel, marginTop: 14 },
  saveButton: { padding: 8 },
  saveText: { fontSize: 22, color: '#9A8058' },
  empty: { paddingVertical: 50, alignItems: 'center' },
  nav: { height: 66, backgroundColor: palette.white, borderTopWidth: 1, borderTopColor: palette.line, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  navIcon: { fontSize: 18, color: '#A8A197' },
  navActive: { color: '#9A8058', fontWeight: '700' },
  navLabel: { fontSize: 8, color: '#9B968D' },
});
