import React, { useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, Pressable, Image, StyleSheet, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';

type Tab = 'Home' | 'Explore' | 'Try-on' | 'Saved' | 'Profile';
type Look = { id: string; name: string; detail: string; audience: 'Men' | 'Women' | 'All'; tag: string };

const palette = { ink: '#17191B', ivory: '#F5F1E9', gold: '#C5A878', muted: '#827D75', panel: '#ECE7DE', line: '#E5DED3', white: '#FFFFFF' };
const looks: Look[] = [
  { id: '1', name: 'Textured Afro', detail: 'Natural volume · Low maintenance', audience: 'All', tag: 'FACE-FRAMING' },
  { id: '2', name: 'Low Taper Fade', detail: 'Clean sides · Natural finish', audience: 'Men', tag: 'VERSATILE' },
  { id: '3', name: 'Soft Layered Bob', detail: 'Movement · Easy styling', audience: 'Women', tag: 'MODERN CLASSIC' },
  { id: '4', name: 'Knotless Braids', detail: 'Protective style · Longer wear', audience: 'Women', tag: 'PROTECTIVE' },
  { id: '5', name: 'Two-Strand Twists', detail: 'Defined texture · Growth-friendly', audience: 'All', tag: 'NATURAL TEXTURE' },
  { id: '6', name: 'Waves + Taper', detail: 'Defined finish · Regular upkeep', audience: 'Men', tag: 'SHARP FINISH' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('Home');
  const [filter, setFilter] = useState<'All' | 'Men' | 'Women'>('All');
  const [photo, setPhoto] = useState<string | null>(null);
  const [selected, setSelected] = useState<Look>(looks[0]);
  const [saved, setSaved] = useState<string[]>(['1', '5']);
  const [sampleShown, setSampleShown] = useState(false);

  const choosePhoto = async (camera = false) => {
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow access to choose a photo for your hairstyle consultation.');
        return;
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.9 });
      if (!result.canceled && result.assets[0]) {
        setPhoto(result.assets[0].uri);
        setSampleShown(false);
        setTab('Try-on');
      }
    } catch {
      Alert.alert('Unable to open photos', 'Please try again.');
    }
  };

  const toggleSave = (id: string) => setSaved(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  const openLook = (look: Look) => { setSelected(look); setTab('Try-on'); };
  const filtered = looks.filter(look => filter === 'All' || look.audience === filter || look.audience === 'All');

  const header = (eyebrow: string, title: string, subtitle: string) => (
    <View style={s.header}>
      <Text style={s.eyebrow}>{eyebrow}</Text>
      <Text style={s.pageTitle}>{title}</Text>
      <Text style={s.subtitle}>{subtitle}</Text>
    </View>
  );

  const action = (label: string, onPress: () => void, secondary = false) => (
    <Pressable onPress={onPress} style={[s.button, secondary && s.buttonSecondary]}>
      <Text style={[s.buttonText, secondary && s.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );

  const lookCard = (look: Look) => (
    <View key={look.id} style={s.lookCard}>
      <Pressable style={s.lookMain} onPress={() => openLook(look)}>
        <View style={s.lookArt}><Text style={s.lookLetter}>H</Text><Text style={s.artCaption}>STYLE STUDY</Text></View>
        <View style={s.lookCopy}>
          <Text style={s.tag}>{look.tag}</Text>
          <Text style={s.lookName}>{look.name}</Text>
          <Text style={s.lookDetail}>{look.detail}</Text>
        </View>
      </Pressable>
      <Pressable onPress={() => toggleSave(look.id)} style={s.saveButton}>
        <Text style={s.saveText}>{saved.includes(look.id) ? '♥' : '♡'}</Text>
      </Pressable>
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
      <Text style={s.sectionTitle}>A good place to start</Text>
      <View style={s.quickRow}>
        <Pressable style={s.quickTile} onPress={() => choosePhoto()}><Text style={s.eyebrow}>01</Text><Text style={s.quickTitle}>Upload a photo</Text><Text style={s.lookDetail}>Start with a clear selfie.</Text></Pressable>
        <Pressable style={s.quickTile} onPress={() => setTab('Explore')}><Text style={s.eyebrow}>02</Text><Text style={s.quickTitle}>Explore styles</Text><Text style={s.lookDetail}>Find your next direction.</Text></Pressable>
      </View>
      <Text style={s.sectionTitle}>Trending directions</Text>
      {looks.slice(0, 3).map(lookCard)}
      <Text style={s.disclaimer}>Style guidance only. Face shape and hair characteristics are estimates, not definitive assessments.</Text>
    </ScrollView>
  );

  const explore = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('THE STYLE EDIT', 'Find your next look.', 'Explore cuts, shapes and protective styles across every hair journey.')}
      <View style={s.filters}>{(['All', 'Men', 'Women'] as const).map(value => <Pressable key={value} onPress={() => setFilter(value)} style={[s.filter, filter === value && s.filterActive]}><Text style={[s.filterText, filter === value && s.filterTextActive]}>{value}</Text></Pressable>)}</View>
      {filtered.map(lookCard)}
    </ScrollView>
  );

  const tryOn = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('THE VIRTUAL STUDIO', 'See it before you style it.', 'Choose a photo, then select a hairstyle to explore.')}
      <Pressable style={s.photoFrame} onPress={() => choosePhoto()}>
        {photo ? <Image source={{ uri: photo }} style={s.photo} /> : <View style={s.photoPlaceholder}><Text style={s.plus}>＋</Text><Text style={s.quickTitle}>Add your photo</Text><Text style={s.lookDetail}>Use a clear, front-facing portrait in good light.</Text></View>}
      </Pressable>
      <View style={s.buttonRow}><View style={s.flex}>{action('CHOOSE PHOTO', () => choosePhoto())}</View><View style={s.flex}>{action('TAKE SELFIE', () => choosePhoto(true), true)}</View></View>
      <Text style={s.sectionTitle}>Choose a style to preview</Text>
      {looks.map(look => <Pressable key={look.id} onPress={() => setSelected(look)} style={[s.choice, selected.id === look.id && s.choiceActive]}><View><Text style={s.lookName}>{look.name}</Text><Text style={s.lookDetail}>{look.detail}</Text></View><Text style={s.eyebrow}>{selected.id === look.id ? 'SELECTED' : '○'}</Text></Pressable>)}
      <View style={s.analysisPanel}>
        <Text style={s.eyebrow}>YOUR SELECTED LOOK</Text><Text style={s.pageTitleSmall}>{selected.name}</Text>
        <Text style={s.lookDetail}>The intended AI preview will preserve your face and identity while changing the hairstyle.</Text>
        {action(photo ? 'RUN SAMPLE ANALYSIS' : 'ADD A PHOTO TO CONTINUE', () => photo ? setSampleShown(true) : choosePhoto())}
        {sampleShown && <View style={s.sample}><Text style={s.eyebrow}>SAMPLE STATE — NOT AI OUTPUT</Text><Text style={s.quickTitle}>Your consultation flow is ready.</Text><Text style={s.lookDetail}>Live face analysis and generative hairstyle rendering are not connected in this prototype.</Text></View>}
      </View>
      <Text style={s.disclaimer}>This prototype keeps the selected photo on-device. Production processing will require explicit consent and deletion controls.</Text>
    </ScrollView>
  );

  const savedScreen = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('YOUR COLLECTION', 'Looks worth keeping.', 'Save inspiration and build a shortlist for your next appointment.')}
      {saved.length ? looks.filter(look => saved.includes(look.id)).map(lookCard) : <View style={s.empty}><Text style={s.quickTitle}>Your collection starts here.</Text>{action('EXPLORE STYLES', () => setTab('Explore'))}</View>}
    </ScrollView>
  );

  const profile = () => (
    <ScrollView contentContainerStyle={s.content}>
      {header('YOUR HAIR JOURNEY', 'A little more you.', 'Your preferences and privacy, in one place.')}
      <View style={s.profileCard}><Text style={s.profileLetter}>H</Text><Text style={s.quickTitle}>Your HAIRLAB profile</Text><Text style={s.lookDetail}>Personalise your recommendations as you explore.</Text></View>
      {['Style preferences', 'Hair goals', 'Photo privacy', 'Membership'].map((item, index) => <View key={item} style={s.setting}><Text style={s.lookName}>{item}</Text><Text style={s.lookDetail}>{['Choose the looks you want to discover', 'Length, maintenance and styling priorities', 'Review photo processing and deletion settings', 'Manage your plan and saved generations'][index]}</Text></View>)}
      <Text style={s.disclaimer}>Account, privacy and billing services are interface placeholders and will be implemented before launch.</Text>
    </ScrollView>
  );

  const screens: Record<Tab, () => React.ReactNode> = { Home: home, Explore: explore, 'Try-on': tryOn, Saved: savedScreen, Profile: profile };
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" backgroundColor={palette.ivory} />
      <View style={s.topBar}><Text style={s.wordmark}>HAIRLAB<Text style={{ color: palette.gold }}>.</Text></Text><Text style={s.topMeta}>PERSONAL STYLE, REIMAGINED</Text></View>
      <View style={s.screen}>{screens[tab]()}</View>
      <View style={s.nav}>{(['Home', 'Explore', 'Try-on', 'Saved', 'Profile'] as Tab[]).map((item, index) => <Pressable key={item} onPress={() => setTab(item)} style={s.navItem}><Text style={[s.navIcon, tab === item && s.navActive]}>{['⌂', '◫', '✳', '♡', '○'][index]}</Text><Text style={[s.navLabel, tab === item && s.navActive]}>{item}</Text></Pressable>)}</View>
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
  pageTitleSmall: { fontSize: 23, fontWeight: '600', color: palette.ink, marginBottom: 7 },
  subtitle: { fontSize: 13, lineHeight: 20, color: palette.muted, marginTop: 10, maxWidth: 310 },
  hero: { backgroundColor: palette.ink, minHeight: 270, padding: 22, marginBottom: 28, justifyContent: 'center', overflow: 'hidden' },
  heroEyebrow: { color: palette.gold, fontSize: 8, letterSpacing: 1.6, fontWeight: '700' },
  heroTitle: { color: palette.ivory, fontSize: 29, lineHeight: 35, maxWidth: 270, marginTop: 28, fontWeight: '500' },
  heroBody: { color: '#C5C0B8', fontSize: 12, lineHeight: 18, maxWidth: 245, marginTop: 10 },
  heroLink: { color: palette.ivory, fontSize: 9, letterSpacing: 1.2, fontWeight: '700', marginTop: 25 },
  heroMark: { position: 'absolute', right: -8, bottom: -65, fontSize: 190, color: '#292D2E', fontWeight: '200' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: palette.ink, marginBottom: 14, marginTop: 5 },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 26 },
  quickTile: { flex: 1, backgroundColor: palette.panel, padding: 15, minHeight: 116 },
  quickTitle: { fontSize: 15, color: palette.ink, fontWeight: '600', marginTop: 8 },
  lookCard: { flexDirection: 'row', backgroundColor: palette.white, marginBottom: 11, minHeight: 108, alignItems: 'center' },
  lookMain: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  lookArt: { width: 92, height: 108, backgroundColor: '#D8D0C3', alignItems: 'center', justifyContent: 'center' },
  lookLetter: { fontSize: 48, color: '#B5A68F', fontWeight: '200' },
  artCaption: { fontSize: 6, letterSpacing: 1, color: '#746B5E' },
  lookCopy: { flex: 1, padding: 12 },
  tag: { fontSize: 7, letterSpacing: 1.1, color: '#9A8058', fontWeight: '700' },
  lookName: { fontSize: 16, color: palette.ink, fontWeight: '600', marginTop: 5 },
  lookDetail: { fontSize: 10, color: palette.muted, marginTop: 4, lineHeight: 16 },
  saveButton: { padding: 14 },
  saveText: { fontSize: 21, color: '#9A8058' },
  disclaimer: { fontSize: 9, lineHeight: 15, color: '#999187', marginTop: 18 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  filter: { paddingHorizontal: 18, paddingVertical: 9, borderWidth: 1, borderColor: palette.line },
  filterActive: { backgroundColor: palette.ink, borderColor: palette.ink },
  filterText: { fontSize: 10, color: palette.muted },
  filterTextActive: { color: palette.ivory },
  photoFrame: { height: 320, backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoPlaceholder: { alignItems: 'center', padding: 30 },
  plus: { fontSize: 36, color: '#A58D68' },
  buttonRow: { flexDirection: 'row', gap: 9, marginTop: 12, marginBottom: 25 },
  flex: { flex: 1 },
  button: { backgroundColor: palette.ink, minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 10 },
  buttonSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: palette.ink },
  buttonText: { fontSize: 9, letterSpacing: 1, fontWeight: '700', color: palette.ivory },
  buttonTextSecondary: { color: palette.ink },
  choice: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: palette.line, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  choiceActive: { paddingHorizontal: 12, backgroundColor: '#EAE3D7' },
  analysisPanel: { backgroundColor: palette.panel, padding: 18, marginTop: 24 },
  sample: { borderTopWidth: 1, borderTopColor: palette.line, marginTop: 17, paddingTop: 14 },
  empty: { paddingVertical: 50, alignItems: 'center' },
  profileCard: { backgroundColor: palette.panel, padding: 22, alignItems: 'center', marginBottom: 18 },
  profileLetter: { width: 60, height: 60, borderRadius: 30, textAlign: 'center', textAlignVertical: 'center', backgroundColor: palette.ink, color: palette.gold, fontSize: 28, overflow: 'hidden', paddingTop: 12 },
  setting: { paddingVertical: 17, borderBottomWidth: 1, borderBottomColor: palette.line },
  nav: { height: 66, backgroundColor: palette.white, borderTopWidth: 1, borderTopColor: palette.line, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  navIcon: { fontSize: 18, color: '#A8A197' },
  navActive: { color: '#9A8058', fontWeight: '700' },
  navLabel: { fontSize: 8, color: '#9B968D' }
});