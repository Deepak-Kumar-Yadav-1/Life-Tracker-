import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  SafeAreaView, ScrollView, StatusBar, StyleSheet, Switch, Text,
  TextInput, TouchableOpacity, View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { addEntry, deleteEntry, Entry, Kind, listEntries, updateEntry } from './src/db';

type Tab = 'Home' | 'Habits' | 'Goals' | 'Planner' | 'Notes';
type Theme = { bg: string; surface: string; surface2: string; text: string; muted: string; line: string; primary: string; green: string; red: string; orange: string; input: string };
const dark: Theme = { bg:'#0B1020', surface:'#141C2F', surface2:'#1C2940', text:'#F4F7FC', muted:'#91A0B8', line:'#26344D', primary:'#8B7CFF', green:'#42D6A4', red:'#FF6B78', orange:'#FFB86B', input:'#10192B' };
const light: Theme = { bg:'#F4F6FB', surface:'#FFFFFF', surface2:'#EEF1F8', text:'#182238', muted:'#77839A', line:'#E0E5EF', primary:'#6557E8', green:'#159B72', red:'#D94F62', orange:'#D98A31', input:'#F7F8FC' };
const today = () => new Date().toISOString().slice(0,10);
const labels: Record<Kind,string> = { habit:'Habit', task:'Daily task', goal:'Goal', workout:'Workout', homework:'Homework', note:'Note' };

export default function App() {
  const [isDark, setIsDark] = useState(true);
  const [tab, setTab] = useState<Tab>('Home');
  const [items, setItems] = useState<Entry[]>([]);
  const [modal, setModal] = useState(false);
  const [kind, setKind] = useState<Kind>('task');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [category, setCategory] = useState('');
  const [dueDate, setDueDate] = useState(today());
  const [priority, setPriority] = useState('Normal');
  const [filter, setFilter] = useState<'All'|'Pending'|'Done'>('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Entry|null>(null);
  const [ready, setReady] = useState(false);
  const c = isDark ? dark : light;
  const styles = useMemo(() => makeStyles(c), [c]);

  const refresh = useCallback(async () => { try { setItems(await listEntries()); setReady(true); } catch (e) { Alert.alert('Database error', 'LifeTrack could not open its local database.'); } }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const openAdd = (k: Kind) => { setEditing(null); setKind(k); setTitle(''); setDetail(''); setCategory(''); setDueDate(today()); setPriority('Normal'); setModal(true); };
  const openEdit = (entry: Entry) => { setEditing(entry); setKind(entry.kind); setTitle(entry.title); setDetail(entry.detail); setCategory(entry.category); setDueDate(entry.dueDate || today()); setPriority(entry.priority); setModal(true); };
  const save = async () => {
    if (!title.trim()) { Alert.alert('Add a title', 'Please enter a title first.'); return; }
    const payload = { kind, title, detail, category, dueDate: kind === 'note' ? '' : dueDate, done: editing?.done ?? 0, priority };
    try { if (editing) await updateEntry(editing.id, payload); else await addEntry(payload); setModal(false); await refresh(); }
    catch { Alert.alert('Could not save', 'Please try again.'); }
  };
  const toggle = async (entry: Entry) => { await updateEntry(entry.id, { done: entry.done ? 0 : 1 }); refresh(); };
  const remove = (entry: Entry) => Alert.alert('Delete item?', `Delete “${entry.title}”?`, [{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:async()=>{await deleteEntry(entry.id);refresh();}}]);

  const habits = items.filter(x=>x.kind==='habit');
  const tasks = items.filter(x=>x.kind==='task');
  const todayHabits = habits.filter(x=>x.dueDate===today());
  const todayTasks = tasks.filter(x=>x.dueDate===today());
  const completedToday = [...todayHabits,...todayTasks].filter(x=>x.done).length;
  const totalToday = todayHabits.length + todayTasks.length;
  const percent = totalToday ? Math.round(completedToday/totalToday*100) : 0;
  const visible = items.filter(x => {
    const matchTab = tab==='Habits' ? x.kind==='habit' : tab==='Goals' ? x.kind==='goal' : tab==='Notes' ? x.kind==='note' : tab==='Planner' ? ['task','workout','homework'].includes(x.kind) : true;
    const matchSearch = (x.title+' '+x.detail+' '+x.category).toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter==='All' || (filter==='Done' ? x.done===1 : x.done===0);
    return matchTab && matchSearch && matchFilter;
  });

  const iconFor = (k: Kind): keyof typeof Ionicons.glyphMap => ({habit:'repeat',task:'checkbox-outline',goal:'flag-outline',workout:'barbell-outline',homework:'book-outline',note:'document-text-outline'}[k]);
  const renderEntry = ({item}: {item:Entry}) => (
    <Pressable onPress={()=>openEdit(item)} style={styles.entry}>
      <Pressable onPress={()=>item.kind==='note'?openEdit(item):toggle(item)} style={[styles.check,{borderColor:item.done?c.green:c.line,backgroundColor:item.done?c.green+'22':'transparent'}]}>
        <Ionicons name={item.kind==='note'?'document-text-outline':item.done?'checkmark':'ellipse-outline'} size={18} color={item.done?c.green:c.muted}/>
      </Pressable>
      <View style={{flex:1}}>
        <Text style={[styles.entryTitle,item.done===1&&item.kind!=='note'?{textDecorationLine:'line-through',color:c.muted}:null]}>{item.title}</Text>
        <Text style={styles.entryMeta}>{labels[item.kind]}{item.category?` · ${item.category}`:''}{item.dueDate?` · ${item.dueDate}`:''}</Text>
        {!!item.detail && <Text numberOfLines={2} style={styles.entryDetail}>{item.detail}</Text>}
      </View>
      <Pressable hitSlop={10} onPress={()=>remove(item)}><Ionicons name="trash-outline" size={18} color={c.muted}/></Pressable>
    </Pressable>
  );

  const header = (titleText:string, subtitle:string) => <View style={styles.pageHeader}><View><Text style={styles.pageTitle}>{titleText}</Text><Text style={styles.subtitle}>{subtitle}</Text></View><Pressable onPress={()=>setIsDark(!isDark)} style={styles.themeButton}><Ionicons name={isDark?'sunny-outline':'moon-outline'} size={20} color={c.text}/></Pressable></View>;
  const addButton = (k:Kind, text:string) => <TouchableOpacity style={styles.addButton} onPress={()=>openAdd(k)}><Ionicons name="add" size={19} color="#FFFFFF"/><Text style={styles.addButtonText}>{text}</Text></TouchableOpacity>;
  const sectionTitle = (s:string) => <Text style={styles.sectionTitle}>{s}</Text>;

  const home = () => <>
    {header('Good morning ✨','A little progress every day.')}
    <View style={styles.hero}>
      <View style={{flex:1}}><Text style={styles.heroEyebrow}>YOUR DAILY OVERVIEW</Text><Text style={styles.heroTitle}>Make today{ '\n' }count.</Text><Text style={styles.heroSub}>{completedToday} of {totalToday} daily items completed</Text></View>
      <View style={styles.progressRing}><Text style={styles.progressNumber}>{percent}%</Text><Text style={styles.progressLabel}>DONE</Text></View>
    </View>
    <View style={styles.statsRow}>
      <Stat label="Habits" value={`${habits.filter(x=>x.done).length}/${habits.length}`} icon="repeat" c={c} />
      <Stat label="Tasks" value={`${tasks.filter(x=>x.done).length}/${tasks.length}`} icon="checkmark-done-outline" c={c}/>
      <Stat label="Goals" value={`${items.filter(x=>x.kind==='goal').length}`} icon="flag-outline" c={c}/>
    </View>
    <View style={styles.sectionHeader}>{sectionTitle("Today's focus")}<Pressable onPress={()=>setTab('Planner')}><Text style={styles.link}>View planner</Text></Pressable></View>
    { [...todayHabits,...todayTasks].slice(0,5).map(x=><View key={x.id}>{renderEntry({item:x})}</View>) }
    {totalToday===0 && <Empty text="Your day is a blank canvas. Add a habit or task to get started."/>}
    {sectionTitle('Quick add')}
    <View style={styles.quickGrid}>{(['habit','task','goal','workout','homework','note'] as Kind[]).map(k=><Pressable key={k} style={styles.quickItem} onPress={()=>openAdd(k)}><View style={styles.quickIcon}><Ionicons name={iconFor(k)} size={19} color={c.primary}/></View><Text style={styles.quickText}>Add {labels[k]}</Text></Pressable>)}</View>
  </>;

  const content = () => {
    if (tab==='Home') return home();
    const config:Record<Exclude<Tab,'Home'>,{title:string;sub:string;kinds:Kind[];add:Kind;button:string}> = {
      Habits:{title:'Your habits',sub:'Small actions. Lasting change.',kinds:['habit'],add:'habit',button:'Add habit'},
      Goals:{title:'Your goals',sub:'Turn intentions into milestones.',kinds:['goal'],add:'goal',button:'Add goal'},
      Planner:{title:'Daily planner',sub:'Keep work, fitness and study in sync.',kinds:['task','workout','homework'],add:'task',button:'Add task'},
      Notes:{title:'Your notepad',sub:'Capture thoughts before they disappear.',kinds:['note'],add:'note',button:'New note'}
    };
    const cfg=config[tab];
    return <>{header(cfg.title,cfg.sub)}
      {tab==='Planner' && <View style={styles.quickGrid}>{(['task','workout','homework'] as Kind[]).map(k=><Pressable key={k} style={styles.quickItem} onPress={()=>openAdd(k)}><View style={styles.quickIcon}><Ionicons name={iconFor(k)} size={19} color={c.primary}/></View><Text style={styles.quickText}>Add {labels[k]}</Text></Pressable>)}</View>}
      {tab!=='Planner' && addButton(cfg.add,cfg.button)}
      <TextInput value={search} onChangeText={setSearch} placeholder="Search..." placeholderTextColor={c.muted} style={styles.search}/>
      <View style={styles.filters}>{(['All','Pending','Done'] as const).map(f=><Pressable key={f} onPress={()=>setFilter(f)} style={[styles.filter,{backgroundColor:filter===f?c.primary:c.surface}]}><Text style={[styles.filterText,{color:filter===f?'#FFFFFF':c.muted}]}>{f}</Text></Pressable>)}</View>
      {visible.filter(x=>cfg.kinds.includes(x.kind)).length===0 ? <Empty text="Nothing here yet. Add your first item to get started."/> : visible.filter(x=>cfg.kinds.includes(x.kind)).map(x=><View key={x.id}>{renderEntry({item:x})}</View>)}
    </>;
  };

  if (!ready) return <SafeAreaView style={[styles.safe,{justifyContent:'center',alignItems:'center'}]}><Text style={styles.pageTitle}>LifeTrack</Text><Text style={styles.subtitle}>Preparing your personal space…</Text></SafeAreaView>;
  return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style={isDark?'light':'dark'}/><StatusBar barStyle={isDark?'light-content':'dark-content'} backgroundColor={c.bg}/>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">{content()}</ScrollView>
      <View style={styles.nav}>{(['Home','Habits','Goals','Planner','Notes'] as Tab[]).map(t=>{const active=tab===t;const ic:Record<Tab,keyof typeof Ionicons.glyphMap>={Home:'home',Habits:'repeat',Goals:'flag',Planner:'calendar',Notes:'document-text'};return <Pressable key={t} onPress={()=>{setTab(t);setSearch('');setFilter('All');}} style={styles.navItem}><Ionicons name={active?ic[t]:`${ic[t]}-outline` as keyof typeof Ionicons.glyphMap} size={21} color={active?c.primary:c.muted}/><Text style={[styles.navLabel,{color:active?c.primary:c.muted}]}>{t}</Text></Pressable>;})}</View>
    </KeyboardAvoidingView>
    <Modal visible={modal} transparent animationType="slide" onRequestClose={()=>setModal(false)}>
      <View style={styles.modalBackdrop}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={styles.modalKeyboard}><View style={styles.modalCard}>
        <View style={styles.modalHead}><View><Text style={styles.modalTitle}>{editing?'Edit':'Create'} {labels[kind]}</Text><Text style={styles.subtitle}>Keep it clear and actionable.</Text></View><Pressable onPress={()=>setModal(false)}><Ionicons name="close-circle" size={27} color={c.muted}/></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={styles.fieldLabel}>TITLE *</Text><TextInput value={title} onChangeText={setTitle} placeholder={`Enter ${labels[kind].toLowerCase()} title`} placeholderTextColor={c.muted} style={styles.input}/>
          <Text style={styles.fieldLabel}>DETAILS</Text><TextInput value={detail} onChangeText={setDetail} placeholder="Add a description or details..." placeholderTextColor={c.muted} multiline style={[styles.input,{height:90,textAlignVertical:'top'}]}/>
          {kind!=='note' && <><Text style={styles.fieldLabel}>{kind==='homework'?'SUBJECT / CATEGORY':'CATEGORY'}</Text><TextInput value={category} onChangeText={setCategory} placeholder={kind==='homework'?'e.g. English, Maths':'e.g. Personal, Fitness, Career'} placeholderTextColor={c.muted} style={styles.input}/><Text style={styles.fieldLabel}>DATE (YYYY-MM-DD)</Text><TextInput value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" placeholderTextColor={c.muted} style={styles.input}/><Text style={styles.fieldLabel}>PRIORITY</Text><View style={styles.priorityRow}>{['Low','Normal','High'].map(p=><Pressable key={p} onPress={()=>setPriority(p)} style={[styles.priority,{backgroundColor:priority===p?c.primary:c.surface2}]}><Text style={{color:priority===p?'#FFFFFF':c.text,fontWeight:'600'}}>{p}</Text></Pressable>)}</View></>}
          {editing && kind!=='note' && <View style={styles.doneRow}><Text style={styles.fieldLabel}>COMPLETED</Text><Switch value={!!editing.done} onValueChange={v=>setEditing({...editing,done:v?1:0})} trackColor={{true:c.green,false:c.line}}/></View>}
          <TouchableOpacity onPress={save} style={styles.saveButton}><Text style={styles.saveText}>{editing?'Save changes':'Create'} {labels[kind]}</Text></TouchableOpacity>
        </ScrollView>
      </View></KeyboardAvoidingView></View>
    </Modal>
  </SafeAreaView>;
}

function Stat({label,value,icon,c}:{label:string;value:string;icon:keyof typeof Ionicons.glyphMap;c:Theme}) { return <View style={{flex:1,backgroundColor:c.surface,borderRadius:16,padding:13,borderWidth:1,borderColor:c.line}}><Ionicons name={icon} size={18} color={c.primary}/><Text style={{fontSize:20,fontWeight:'800',color:c.text,marginTop:9}}>{value}</Text><Text style={{fontSize:11,color:c.muted,marginTop:3}}>{label}</Text></View>; }
function Empty({text}:{text:string}) { return <View style={{padding:25,alignItems:'center',gap:8}}><Ionicons name="sparkles-outline" size={30} color="#8B7CFF"/><Text style={{color:'#91A0B8',textAlign:'center',lineHeight:20}}>{text}</Text></View>; }
function makeStyles(c:Theme) { return StyleSheet.create({
  safe:{flex:1,backgroundColor:c.bg},scroll:{paddingHorizontal:20,paddingTop:12,paddingBottom:28},pageHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:22},pageTitle:{fontSize:27,fontWeight:'800',letterSpacing:-0.7,color:c.text},subtitle:{fontSize:13,color:c.muted,marginTop:5},themeButton:{height:42,width:42,borderRadius:14,backgroundColor:c.surface,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:c.line},hero:{backgroundColor:'#25234D',borderRadius:24,padding:20,flexDirection:'row',alignItems:'center',marginBottom:14,overflow:'hidden'},heroEyebrow:{fontSize:9,color:'#B8B2FF',fontWeight:'800',letterSpacing:1.3},heroTitle:{fontSize:28,color:'#FFFFFF',fontWeight:'800',lineHeight:33,marginTop:9},heroSub:{fontSize:11,color:'#C4C5E5',marginTop:9},progressRing:{height:94,width:94,borderRadius:47,borderWidth:7,borderColor:'#8B7CFF',alignItems:'center',justifyContent:'center',marginLeft:10},progressNumber:{fontSize:23,fontWeight:'800',color:'#FFFFFF'},progressLabel:{fontSize:8,fontWeight:'800',letterSpacing:1,color:'#C4C5E5',marginTop:2},statsRow:{flexDirection:'row',gap:9,marginBottom:25},sectionTitle:{fontSize:17,fontWeight:'800',color:c.text,marginTop:10,marginBottom:12},sectionHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},link:{color:c.primary,fontSize:12,fontWeight:'700'},entry:{backgroundColor:c.surface,borderWidth:1,borderColor:c.line,borderRadius:16,padding:13,flexDirection:'row',alignItems:'center',gap:11,marginBottom:9},check:{width:34,height:34,borderRadius:12,borderWidth:1.5,alignItems:'center',justifyContent:'center'},entryTitle:{fontSize:14,fontWeight:'700',color:c.text},entryMeta:{fontSize:10,color:c.muted,marginTop:4},entryDetail:{fontSize:11,color:c.muted,marginTop:5,lineHeight:16},quickGrid:{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:5,marginBottom:10},quickItem:{width:'31%',minHeight:82,backgroundColor:c.surface,borderWidth:1,borderColor:c.line,borderRadius:16,alignItems:'center',justifyContent:'center',gap:7,padding:8},quickIcon:{height:34,width:34,borderRadius:12,backgroundColor:c.surface2,alignItems:'center',justifyContent:'center'},quickText:{fontSize:10,fontWeight:'600',color:c.text},addButton:{height:47,backgroundColor:c.primary,borderRadius:14,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7,marginBottom:15},addButtonText:{fontSize:13,fontWeight:'800',color:'#FFFFFF'},search:{height:45,backgroundColor:c.input,borderWidth:1,borderColor:c.line,borderRadius:13,paddingHorizontal:14,color:c.text,marginBottom:12},filters:{flexDirection:'row',gap:8,marginBottom:15},filter:{paddingHorizontal:17,paddingVertical:9,borderRadius:20},filterText:{fontSize:11,fontWeight:'700'},nav:{height:67,backgroundColor:c.surface,borderTopWidth:1,borderTopColor:c.line,flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:5},navItem:{alignItems:'center',justifyContent:'center',gap:4,flex:1},navLabel:{fontSize:9,fontWeight:'700'},modalBackdrop:{flex:1,backgroundColor:'#0009',justifyContent:'flex-end'},modalKeyboard:{width:'100%'},modalCard:{backgroundColor:c.bg,borderTopLeftRadius:25,borderTopRightRadius:25,padding:20,maxHeight:'90%'},modalHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20},modalTitle:{fontSize:21,fontWeight:'800',color:c.text},fieldLabel:{fontSize:10,fontWeight:'800',letterSpacing:1,color:c.muted,marginTop:14,marginBottom:7},input:{backgroundColor:c.input,borderWidth:1,borderColor:c.line,borderRadius:12,paddingHorizontal:13,paddingVertical:12,color:c.text,fontSize:13},priorityRow:{flexDirection:'row',gap:8},priority:{paddingHorizontal:17,paddingVertical:10,borderRadius:12},doneRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:7},saveButton:{backgroundColor:c.primary,borderRadius:14,padding:15,alignItems:'center',marginTop:22,marginBottom:20},saveText:{color:'#FFFFFF',fontSize:14,fontWeight:'800'}
}); }
