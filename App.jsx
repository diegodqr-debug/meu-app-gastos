import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged,
  signOut,
  signInAnonymously
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  onSnapshot, 
  updateDoc
} from 'firebase/firestore';
import { 
  LayoutDashboard, MapPin, Fuel, History, Eye, EyeOff, TrendingUp, 
  DollarSign, Calendar, Plus, Clock, Navigation, PlusCircle, X, 
  Settings, Star, CheckCircle2, Zap, Droplets, CalendarDays, 
  Trash2, Gauge, Activity, Bike, Loader2, LogOut, User, AlertCircle
} from 'lucide-react';

// Configuração do Firebase
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
const appId = typeof __app_id !== 'undefined' ? __app_id : 'gasto-na-rota-v1';

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState(null);
  
  // Estados do App
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showValues, setShowValues] = useState(true);
  const [period, setPeriod] = useState('Dia');
  const [selectedViewDate, setSelectedViewDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Dados sincronizados
  const [history, setHistory] = useState([]);
  const [fuelHistory, setFuelHistory] = useState([]);
  const [motoEfficiency, setMotoEfficiency] = useState('35');
  const [favoriteApps, setFavoriteApps] = useState(['iFood', 'Uber', 'Keeta']);

  // Estados Locais (Inputs)
  const [appEntries, setAppEntries] = useState([]);
  const [currentAppName, setCurrentAppName] = useState('');
  const [currentAppValue, setCurrentAppValue] = useState('');
  const [km, setKm] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [checkinDate, setCheckinDate] = useState(new Date().toISOString().split('T')[0]);
  const [checkinDone, setCheckinDone] = useState(false);
  const [fuelDate, setFuelDate] = useState(new Date().toISOString().split('T')[0]);
  const [fuelValue, setFuelValue] = useState('');
  const [fuelLiters, setFuelLiters] = useState('');
  const [fuelOdometer, setFuelOdometer] = useState('');
  const [fuelDone, setFuelDone] = useState(false);
  const [newFavName, setNewFavName] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Monitorizar Estado de Autenticação
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthChecking(false);
      if (!currentUser) setLoading(false);
    }, (error) => {
      console.error("Erro na auth:", error);
      setAuthError("Erro ao verificar autenticação.");
      setAuthChecking(false);
    });
    
    const timer = setTimeout(() => {
      setAuthChecking(false);
    }, 5000);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  // Sincronizar Dados do Firestore
  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'userdata', 'main');

    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.history) setHistory(data.history);
        if (data.fuelHistory) setFuelHistory(data.fuelHistory);
        if (data.motoEfficiency) setMotoEfficiency(data.motoEfficiency);
        if (data.favoriteApps) setFavoriteApps(data.favoriteApps);
      } else {
        setDoc(userDocRef, {
          history: [],
          fuelHistory: [],
          motoEfficiency: '35',
          favoriteApps: ['iFood', 'Uber', 'Keeta']
        });
      }
      setLoading(false);
    }, (error) => {
      console.error("Erro ao ler dados:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Erro no login Google:", error);
      if (error.code === 'auth/popup-blocked') {
        setAuthError("O teu browser bloqueou a janela de login. Por favor, autoriza pop-ups.");
      } else {
        setAuthError("Não foi possível entrar com o Google. Tenta novamente.");
      }
    }
  };

  const handleGuestLogin = async () => {
    setAuthError(null);
    try {
      await signInAnonymously(auth);
    } catch (error) {
      setAuthError("Erro ao entrar como convidado.");
    }
  };

  const handleLogout = () => signOut(auth);

  const saveData = async (newData) => {
    if (!user) return;
    const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'userdata', 'main');
    try {
      await updateDoc(userDocRef, newData);
    } catch (err) {
      console.error("Erro ao salvar:", err);
    }
  };

  // Funções de Auxílio
  const formatCurrency = (val) => {
    let value = val.replace(/\D/g, "");
    if (value === "") return "";
    return (parseInt(value) / 100).toFixed(2).replace(".", ",");
  };

  const formatLitersAutomatic = (val) => {
    let value = val.replace(/\D/g, "");
    if (value === "") return "";
    const numberValue = parseInt(value) / 100;
    return numberValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatKm = (val) => val.replace(/\D/g, "");
  const formatTimeMask = (val) => {
    let value = val.replace(/\D/g, ""); 
    if (value.length > 4) value = value.slice(0, 4);
    if (value.length >= 3) return value.slice(0, 2) + ":" + value.slice(2);
    return value;
  };

  const addAppEntry = () => {
    if (currentAppName.trim() !== '' && currentAppValue !== '') {
      const newEntry = { id: Date.now(), name: currentAppName.trim(), value: currentAppValue };
      setAppEntries([...appEntries, newEntry]);
      setCurrentAppName('');
      setCurrentAppValue('');
    }
  };

  const removeAppEntry = (id) => setAppEntries(appEntries.filter(entry => entry.id !== id));

  const addFavorite = () => {
    if (newFavName.trim() !== '' && !favoriteApps.includes(newFavName.trim())) {
      const updated = [...favoriteApps, newFavName.trim()];
      setFavoriteApps(updated);
      saveData({ favoriteApps: updated });
      setNewFavName('');
    }
  };

  const removeFavorite = (name) => {
    const updated = favoriteApps.filter(app => app !== name);
    setFavoriteApps(updated);
    saveData({ favoriteApps: updated });
  };

  const deleteHistoryItem = (id) => {
    const updated = history.filter(item => item.id !== id);
    setHistory(updated);
    saveData({ history: updated });
  };

  const deleteFuelItem = (id) => {
    const updated = fuelHistory.filter(item => item.id !== id);
    setFuelHistory(updated);
    saveData({ fuelHistory: updated });
  };

  const updateEfficiency = (val) => {
    const clean = formatKm(val);
    setMotoEfficiency(clean);
    saveData({ motoEfficiency: clean });
  };

  const totalGanhos = appEntries.reduce((acc, curr) => acc + parseFloat(curr.value.replace(',', '.')), 0);
  const kmNum = parseFloat(km) || 0;
  const efficiencyNum = parseFloat(motoEfficiency) || 35;
  const valorPorKm = kmNum > 0 ? (totalGanhos / kmNum) : 0;
  const litrosGastos = kmNum > 0 ? (kmNum / efficiencyNum) : 0;

  const calcularHoras = () => {
    if (startTime.length !== 5 || endTime.length !== 5) return "00:00";
    const [hStart, mStart] = startTime.split(':').map(Number);
    const [hEnd, mEnd] = endTime.split(':').map(Number);
    let diffInMinutes = (hEnd * 60 + mEnd) - (hStart * 60 + mStart);
    if (diffInMinutes < 0) diffInMinutes += 24 * 60;
    return `${Math.floor(diffInMinutes / 60).toString().padStart(2, '0')}h ${(diffInMinutes % 60).toString().padStart(2, '0')}m`;
  };

  const handleFinalizeFuel = async () => {
    const val = parseFloat(fuelValue.replace(',', '.'));
    const litersString = fuelLiters.replace(/\./g, '').replace(',', '.');
    const liters = parseFloat(litersString);
    const odo = parseFloat(fuelOdometer);
    
    if (val > 0 && liters > 0) {
      let realAverage = 0;
      if (fuelHistory.length > 0 && odo > 0) {
        const lastEntry = fuelHistory[0]; 
        if (lastEntry.odometer > 0 && odo > lastEntry.odometer) {
          const kmPercorrido = odo - lastEntry.odometer;
          realAverage = kmPercorrido / liters;
        }
      }

      const newFuelItem = {
        id: Date.now(),
        type: 'fuel',
        date: fuelDate,
        value: val,
        liters: liters,
        odometer: odo || 0,
        realAverage: realAverage
      };

      const updated = [newFuelItem, ...fuelHistory];
      setFuelHistory(updated);
      await saveData({ fuelHistory: updated });
      
      setFuelValue('');
      setFuelLiters('');
      setFuelOdometer('');
      setFuelDate(new Date().toISOString().split('T')[0]);
      setFuelDone(true);
      setTimeout(() => setFuelDone(false), 1500);
    }
  };

  const handleFinalizeCheckin = async () => {
    if (totalGanhos > 0) {
      const newHistoryItem = {
        id: Date.now(),
        type: 'checkin',
        date: checkinDate,
        value: totalGanhos,
        km: kmNum,
        apps: [...appEntries],
        duration: calcularHoras(),
        startTime,
        endTime
      };
      
      const updated = [newHistoryItem, ...history];
      setHistory(updated);
      await saveData({ history: updated });

      setAppEntries([]);
      setKm('');
      setStartTime('');
      setEndTime('');
      setCheckinDate(new Date().toISOString().split('T')[0]);
      setCheckinDone(true);
      setTimeout(() => {
        setCheckinDone(false);
        setActiveTab('dashboard');
      }, 1500);
    }
  };

  const calculateTotals = (selectedPeriod, filterDate) => {
    const targetDate = new Date(filterDate + "T00:00:00");
    const filterFn = (item) => {
      const itemDate = new Date(item.date + "T00:00:00");
      if (selectedPeriod === 'Dia') return item.date === filterDate;
      if (selectedPeriod === 'Semana') {
        const day = targetDate.getDay(); 
        const diffToMonday = targetDate.getDate() - day + (day === 0 ? -6 : 1); 
        const firstDayOfWeek = new Date(targetDate);
        firstDayOfWeek.setDate(diffToMonday);
        const lastDayOfWeek = new Date(firstDayOfWeek);
        lastDayOfWeek.setDate(firstDayOfWeek.getDate() + 6);
        return itemDate >= firstDayOfWeek && itemDate <= lastDayOfWeek;
      }
      if (selectedPeriod === 'Mês') {
        return itemDate.getMonth() === targetDate.getMonth() && itemDate.getFullYear() === targetDate.getFullYear();
      }
      if (selectedPeriod === 'Ano') return itemDate.getFullYear() === targetDate.getFullYear();
      return true;
    };

    const faturamento = history.filter(filterFn).reduce((acc, curr) => acc + curr.value, 0);
    const custos = fuelHistory.filter(filterFn).reduce((acc, curr) => acc + curr.value, 0);
    const diasTrabalhados = new Set(history.filter(filterFn).map(item => item.date)).size;
    return { faturamento, custos, lucro: faturamento - custos, diasTrabalhados };
  };

  const totals = calculateTotals(period, selectedViewDate);
  const validAverages = fuelHistory.filter(f => f.realAverage > 0);
  const mediaRealGeral = validAverages.length > 0 
    ? validAverages.reduce((acc, curr) => acc + curr.realAverage, 0) / validAverages.length 
    : 0;

  const Card = ({ title, value, icon: Icon, color, subtitle, isCurrency = true, suffix = "" }) => (
    <div className={`relative overflow-hidden rounded-3xl bg-slate-900/40 border-l-[6px] ${color} p-5 mb-4 backdrop-blur-md border border-slate-800/50 shadow-xl animate-in`}>
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl bg-slate-800/80 ${color.replace('border-', 'text-')}`}>
            <Icon size={20} />
          </div>
          <span className="text-gray-300 font-semibold tracking-wide">{title}</span>
        </div>
        {isCurrency && (
          <button onClick={() => setShowValues(!showValues)} className="p-2 text-gray-500 active:text-white">
            {showValues ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      <div className="mb-2">
        {(!isCurrency || showValues) ? (
          <h2 className="text-3xl font-bold text-white tracking-tight">
            {isCurrency && <span className="text-lg font-medium text-gray-500 mr-1">R$</span>}
            {isCurrency ? value.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : value}
            {suffix && <span className="text-sm ml-1 text-gray-400">{suffix}</span>}
          </h2>
        ) : (
          <div className="flex gap-1.5 py-3">
            {[1,2,3,4,5,6].map(i => <div key={i} className="w-2.5 h-2.5 rounded-full bg-slate-700" />)}
          </div>
        )}
        <p className="text-xs font-medium text-gray-500 mt-2 uppercase tracking-wider">{subtitle}</p>
      </div>
    </div>
  );

  // Login
  if (!user && !authChecking) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-blue-600/20 rounded-3xl flex items-center justify-center text-blue-500 mb-8 border border-blue-500/20">
          <MapPin size={48} />
        </div>
        <h1 className="text-4xl font-black text-white mb-2 tracking-tighter">Gasto vs Finanças</h1>
        <p className="text-slate-500 text-sm mb-12 uppercase tracking-[0.2em] font-bold">Controle financeiro pessoal</p>
        
        <div className="w-full max-w-xs space-y-3">
          <button 
            onClick={handleGoogleLogin}
            className="w-full bg-white text-black py-4 rounded-2xl font-black flex items-center justify-center gap-4 active:scale-95 transition-transform shadow-2xl"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            ENTRAR COM GOOGLE
          </button>

          <button 
            onClick={handleGuestLogin}
            className="w-full bg-slate-900 text-slate-400 py-3 rounded-2xl font-bold text-xs uppercase tracking-widest border border-slate-800 active:scale-95 transition-transform"
          >
            Acesso Rápido (Convidado)
          </button>
        </div>
        
        {authError && (
          <div className="mt-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-3 text-rose-500 text-left">
            <AlertCircle size={20} className="shrink-0" />
            <p className="text-xs font-bold leading-relaxed">{authError}</p>
          </div>
        )}

        <p className="text-slate-600 text-[10px] mt-8 uppercase font-bold tracking-widest px-10 leading-relaxed">
          Os teus dados são guardados de forma privada na tua conta.
        </p>
      </div>
    );
  }

  // Carregamento
  if (loading || authChecking) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center text-white p-10">
        <Loader2 className="animate-spin text-blue-500 mb-4" size={40} />
        <p className="text-sm font-bold uppercase tracking-widest text-slate-500">A carregar a rota...</p>
      </div>
    );
  }

  const renderContent = () => {
    if (checkinDone || fuelDone) {
      return (
        <div className="flex flex-col items-center justify-center h-[70vh] animate-in text-center p-10">
          <div className="w-20 h-20 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 size={48} />
          </div>
          <h2 className="text-2xl font-black text-white">{checkinDone ? 'Relatório Enviado!' : 'Abastecimento Salvo!'}</h2>
          <p className="text-gray-400 mt-2">Os teus dados foram sincronizados.</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="p-5 pb-32">
            <div className="mb-8 pt-8 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {user.photoURL ? (
                    <img src={user.photoURL} className="w-5 h-5 rounded-full border border-blue-500/50" alt="User" />
                  ) : (
                    <User size={14} className="text-blue-500" />
                  )}
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Gasto vs Finanças • {user.displayName ? user.displayName.split(' ')[0] : 'Usuário'}</span>
                </div>
                <h1 className="text-3xl font-black text-white tracking-tight">Resumo</h1>
              </div>
              <div className="flex flex-col gap-2 items-end">
                <button onClick={handleLogout} className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-rose-500 active:bg-rose-500/10" title="Sair">
                  <LogOut size={16} />
                </button>
                <div className="relative bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center gap-2 active:scale-95 transition-transform overflow-hidden">
                  <Calendar size={14} className="text-blue-500" />
                  <span className="text-white text-[10px] font-black uppercase">
                    {new Date(selectedViewDate + "T00:00:00").toLocaleDateString('pt-BR')}
                  </span>
                  <input type="date" value={selectedViewDate} onChange={(e) => setSelectedViewDate(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                </div>
              </div>
            </div>

            <div className="bg-slate-950/50 rounded-[24px] p-1.5 flex mb-6 border border-slate-800/50">
              {['Dia', 'Semana', 'Mês', 'Ano'].map((p) => (
                <button key={p} onClick={() => setPeriod(p)} className={`flex-1 py-3 rounded-[18px] text-xs font-bold uppercase transition-all ${period === p ? 'bg-white text-black shadow-lg' : 'text-gray-500'}`}>{p}</button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-1">
              <Card title="Dias Trabalhados" value={totals.diasTrabalhados} icon={CalendarDays} color="border-orange-500" subtitle={`Frequência em ${period.toLowerCase()}`} isCurrency={false} />
              <Card title="Ganhos Brutos" value={totals.faturamento} icon={TrendingUp} color="border-blue-500" subtitle={`Total em ${period.toLowerCase()}`} />
              <Card title="Gastos Totais" value={totals.custos} icon={Fuel} color="border-rose-500" subtitle="Total combustível" />
              <Card title="Saldo Líquido" value={totals.lucro} icon={DollarSign} color="border-emerald-500" subtitle="O que sobra no bolso" />
            </div>
          </div>
        );
      
      case 'checkin':
        return (
          <div className="p-5 pb-32 animate-in pt-8">
            <div className="flex items-center justify-between mb-6">
               <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-600/20 rounded-2xl border border-blue-500/30 text-blue-400">
                    <MapPin size={24} />
                  </div>
                  <div>
                      <h2 className="text-2xl font-black text-white">Lançar Registro</h2>
                      <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Ganhos e Quilometragem</p>
                  </div>
               </div>
               <button onClick={() => setShowSettings(!showSettings)} className={`p-3 rounded-2xl border transition-all ${showSettings ? 'bg-orange-500/20 border-orange-500/50 text-orange-400' : 'bg-slate-800/40 border-slate-700 text-gray-400'}`}>
                 <Settings size={20} />
               </button>
            </div>

            {showSettings && (
              <div className="space-y-4 mb-6">
                <div className="bg-slate-900/60 p-5 rounded-3xl border border-orange-500/30 animate-in">
                  <label className="text-orange-400 text-[10px] font-black uppercase tracking-widest mb-4 block flex items-center gap-2"><Star size={12} /> Favoritos</label>
                  <div className="flex gap-2 mb-4">
                    <input type="text" placeholder="Nome do Item" value={newFavName} onChange={(e) => setNewFavName(e.target.value)} className="bg-slate-950/50 border border-slate-800 p-3 rounded-xl text-white outline-none font-bold text-xs flex-1" />
                    <button onClick={addFavorite} className="bg-orange-600 p-3 rounded-xl text-white"><Plus size={20} /></button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {favoriteApps.map(app => (
                      <div key={app} className="bg-slate-800 px-3 py-2 rounded-lg flex items-center gap-2 border border-slate-700">
                        <span className="text-[10px] font-bold text-white uppercase">{app}</span>
                        <X size={14} className="text-rose-500 cursor-pointer" onClick={() => removeFavorite(app)} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900/60 p-5 rounded-3xl border border-blue-500/30 animate-in">
                  <label className="text-blue-400 text-[10px] font-black uppercase tracking-widest mb-4 block flex items-center gap-2"><Bike size={12} /> Consumo Médio do Veículo</label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="text" 
                      inputMode="numeric" 
                      placeholder="35" 
                      value={motoEfficiency} 
                      onChange={(e) => updateEfficiency(e.target.value)} 
                      className="bg-slate-950/50 border border-slate-800 p-3 rounded-xl text-white outline-none font-bold text-sm w-20 text-center"
                    />
                    <span className="text-xs font-bold text-gray-400 uppercase">KM/L</span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="relative bg-slate-900/40 p-4 rounded-3xl border border-slate-800/50">
                  <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-2 block">Data</label>
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">
                       {new Date(checkinDate + "T00:00:00").toLocaleDateString('pt-BR')}
                    </span>
                    <Calendar size={14} className="text-blue-500" />
                  </div>
                  <input type="date" className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" value={checkinDate} onChange={(e) => setCheckinDate(e.target.value)} />
                </div>
                <div className="bg-slate-900/40 p-4 rounded-3xl border border-slate-800/50">
                  <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-2 block">KMs Percorridos</label>
                  <input type="text" inputMode="numeric" value={km} onChange={(e) => setKm(formatKm(e.target.value))} placeholder="0" className="bg-transparent text-white w-full outline-none font-bold text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-900/40 p-4 rounded-3xl border border-slate-800/50">
                  <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-2 block text-blue-400">Hora Início</label>
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-blue-500" />
                    <input type="text" inputMode="numeric" placeholder="00:00" value={startTime} onChange={(e) => setStartTime(formatTimeMask(e.target.value))} className="bg-transparent text-white w-full outline-none font-bold text-sm" />
                  </div>
                </div>
                <div className="bg-slate-900/40 p-4 rounded-3xl border border-slate-800/50">
                  <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-2 block text-rose-400">Hora Término</label>
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-rose-500" />
                    <input type="text" inputMode="numeric" placeholder="00:00" value={endTime} onChange={(e) => setEndTime(formatTimeMask(e.target.value))} className="bg-transparent text-white w-full outline-none font-bold text-sm" />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/50">
                <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-4 block">Lançar Detalhes</label>
                <div className="flex flex-wrap gap-2 mb-5">
                  {favoriteApps.map(app => (
                    <button key={app} onClick={() => setCurrentAppName(app)} className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-tighter border transition-all ${currentAppName === app ? 'bg-blue-600 border-blue-400 text-white shadow-lg' : 'bg-slate-950/50 border-slate-800 text-gray-50'}`}>{app}</button>
                  ))}
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-2">
                    <input type="text" placeholder="Nome da Categoria" value={currentAppName} onChange={(e) => setCurrentAppName(e.target.value)} className="bg-slate-950/50 border border-slate-800 p-3 rounded-2xl text-white outline-none font-bold text-xs flex-[2]" />
                    <input type="text" inputMode="numeric" placeholder="R$ 0,00" value={currentAppValue} onChange={(e) => setCurrentAppValue(formatCurrency(e.target.value))} className="bg-slate-950/50 border border-slate-800 p-3 rounded-2xl text-emerald-400 outline-none font-bold text-xs flex-1" />
                  </div>
                  <button onClick={addAppEntry} className="w-full bg-blue-600/20 border border-blue-500/40 text-blue-400 py-3 rounded-2xl font-black text-xs uppercase flex items-center justify-center gap-2"><PlusCircle size={18} /> Adicionar Valor</button>
                </div>
                <div className="mt-6 space-y-2">
                  {appEntries.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between bg-slate-950/30 p-3 rounded-2xl border border-slate-800/50">
                      <span className="text-xs font-bold text-white uppercase">{entry.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-xs font-black text-emerald-400">R$ {entry.value}</span>
                        <X size={16} className="text-rose-500" onClick={() => removeAppEntry(entry.id)} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900/60 p-5 rounded-3xl border border-blue-500/20 animate-in">
                 <label className="text-blue-400 text-[10px] font-black uppercase tracking-widest mb-4 block flex items-center gap-2"><Zap size={12} /> Performance</label>
                 <div className="grid grid-cols-3 gap-2">
                    <div className="bg-slate-950/50 p-3 rounded-2xl border border-slate-800/50 flex flex-col items-center">
                      <span className="text-[8px] font-black text-gray-500 uppercase mb-1">Valor/KM</span>
                      <span className="text-xs font-bold text-white">R$ {valorPorKm.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="bg-slate-950/50 p-3 rounded-2xl border border-slate-800/50 flex flex-col items-center">
                      <span className="text-[8px] font-black text-gray-500 uppercase mb-1">Duração</span>
                      <span className="text-xs font-bold text-white">{calcularHoras()}</span>
                    </div>
                    <div className="bg-slate-950/50 p-3 rounded-2xl border border-slate-800/50 flex flex-col items-center">
                      <span className="text-[8px] font-black text-gray-500 uppercase mb-1 flex items-center gap-1"><Droplets size={8} className="text-blue-400" /> Gasto Estimado</span>
                      <span className="text-xs font-bold text-white">{litrosGastos.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L</span>
                    </div>
                 </div>
                 <div className="mt-4 pt-3 border-t border-slate-800/50 flex flex-col items-center">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Com base no consumo médio do veículo</span>
                    <span className="text-[10px] font-black text-white mt-1 uppercase tracking-widest">{motoEfficiency} KM/L</span>
                 </div>
              </div>

              <button onClick={handleFinalizeCheckin} disabled={appEntries.length === 0} className={`w-full py-5 rounded-3xl font-black uppercase tracking-widest text-sm text-white transition-all ${appEntries.length > 0 ? 'bg-blue-600 shadow-xl' : 'bg-slate-800 text-gray-600 grayscale cursor-not-allowed'}`}>Salvar Registro</button>
            </div>
          </div>
        );

      case 'combustivel':
        return (
          <div className="p-5 pb-32 animate-in pt-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 bg-rose-600/20 rounded-2xl border border-rose-500/30 text-rose-400">
                <Fuel size={24} />
              </div>
              <div>
                  <h2 className="text-2xl font-black text-white">Posto</h2>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Controle de Custos</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-rose-900/40 to-slate-900/60 p-5 rounded-[32px] border border-rose-500/20 shadow-2xl relative overflow-hidden mb-6">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                  <Activity size={80} className="text-rose-500" />
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-rose-500 flex items-center justify-center">
                     <Gauge size={12} className="text-white" />
                  </div>
                  <span className="text-[10px] font-black text-white uppercase tracking-widest">Média Real</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-black text-white">
                    {mediaRealGeral > 0 ? mediaRealGeral.toFixed(1) : "---"}
                  </p>
                  <span className="text-lg font-bold text-rose-500">KM/L</span>
                </div>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/50">
                 <label className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-4 block underline decoration-rose-500 underline-offset-4">Novo Abastecimento</label>
                 <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase mb-2 block">Data e KM do Painel</label>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="relative bg-slate-950/50 border border-slate-800 p-4 rounded-2xl flex items-center justify-between overflow-hidden">
                          <span className="text-white font-bold text-[10px]">
                            {new Date(fuelDate + "T00:00:00").toLocaleDateString('pt-BR')}
                          </span>
                          <Calendar size={12} className="text-rose-500" />
                          <input type="date" value={fuelDate} onChange={(e) => setFuelDate(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                        </div>
                        <input type="text" inputMode="numeric" placeholder="KM Atual" value={fuelOdometer} onChange={(e) => setFuelOdometer(formatKm(e.target.value))} className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl text-blue-400 outline-none font-bold text-xs" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 uppercase mb-2 block">Total Pago</label>
                        <input type="text" inputMode="numeric" placeholder="R$ 0,00" value={fuelValue} onChange={(e) => setFuelValue(formatCurrency(e.target.value))} className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl text-emerald-400 outline-none font-bold text-sm w-full" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 uppercase mb-2 block">Quantidade (L)</label>
                        <input type="text" inputMode="numeric" placeholder="0,00" value={fuelLiters} onChange={(e) => setFuelLiters(formatLitersAutomatic(e.target.value))} className="bg-slate-950/50 border border-slate-800 p-4 rounded-2xl text-rose-400 outline-none font-bold text-sm w-full" />
                      </div>
                    </div>
                 </div>
              </div>

              <button onClick={handleFinalizeFuel} disabled={!fuelValue || !fuelOdometer || !fuelLiters} className={`w-full py-5 rounded-3xl font-black uppercase tracking-widest text-sm text-white transition-all ${fuelValue && fuelOdometer && fuelLiters ? 'bg-rose-600 shadow-xl active:scale-95' : 'bg-slate-800 text-gray-600 grayscale cursor-not-allowed'}`}>Salvar Abastecimento</button>

              {fuelHistory.length > 0 && (
                <div className="mt-8">
                  <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-3 block px-1">Registros Recentes</label>
                  <div className="space-y-2">
                    {fuelHistory.map(f => (
                      <div key={f.id} className="bg-slate-900/30 p-4 rounded-3xl border border-slate-800/50 relative animate-in">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${f.realAverage > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-800 text-slate-500'}`}>
                               <Droplets size={18} />
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-white">{new Date(f.date + "T00:00:00").toLocaleDateString('pt-BR')}</p>
                              <p className="text-[9px] text-gray-500 font-bold uppercase">{f.odometer} KM • {f.liters.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} L</p>
                            </div>
                          </div>
                          <div className="text-right flex items-center gap-4">
                            <div>
                              <p className="text-xs font-black text-white">R$ {f.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                              {f.realAverage > 0 && <p className="text-[10px] font-black text-emerald-400">{f.realAverage.toFixed(1)} KM/L</p>}
                            </div>
                            <button onClick={() => deleteFuelItem(f.id)} className="text-rose-500/20 active:text-rose-500 p-2"><X size={14} /></button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case 'historico':
        return (
          <div className="p-5 pb-32 animate-in pt-8">
            <div className="mb-8">
              <h2 className="text-2xl font-black text-white">Histórico</h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">Todos os lançamentos salvos</p>
            </div>
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-700 text-center">
                <History size={48} className="mb-4 opacity-20" />
                <p className="font-bold text-sm uppercase tracking-tighter">Sem registros</p>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((item) => {
                  const itemDate = new Date(item.date + "T00:00:00");
                  return (
                    <div key={item.id} className="bg-slate-900/40 rounded-3xl border border-slate-800/50 overflow-hidden transition-all">
                      <div className="p-5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl flex flex-col items-center justify-center font-black bg-blue-600/20 text-blue-400">
                            <span className="text-[14px] leading-none">{itemDate.getDate()}</span>
                            <span className="text-[8px] uppercase">{itemDate.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                          </div>
                          <div>
                            <p className="text-white font-black text-sm uppercase tracking-tight">{itemDate.toLocaleDateString('pt-BR')}</p>
                            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"><Navigation size={10} /> {item.km} KM</p>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-3">
                          <div>
                            <p className="text-emerald-400 font-black text-sm">R$ {item.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                            <p className="text-slate-500 text-[10px] font-bold uppercase">{item.duration}</p>
                          </div>
                          <button onClick={() => deleteHistoryItem(item.id)} className="p-2 text-rose-500/30 active:text-rose-500"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-50 font-sans overflow-hidden select-none">
      <main className="h-[calc(100vh-100px)] overflow-y-auto no-scrollbar">
        <div className="max-w-md mx-auto">{renderContent()}</div>
      </main>
      <nav className="fixed bottom-0 left-0 right-0 bg-[#0c111d]/95 backdrop-blur-2xl border-t border-slate-800/50 px-2 pb-8 pt-3 z-50">
        <div className="max-w-md mx-auto flex justify-between items-center">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Resumo' },
            { id: 'checkin', icon: MapPin, label: 'Registro' },
            { id: 'combustivel', icon: Fuel, label: 'Posto' },
            { id: 'historico', icon: History, label: 'Histórico' }
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex flex-col items-center gap-1.5 flex-1 transition-all ${activeTab === tab.id ? 'scale-110 opacity-100' : 'opacity-30'}`}>
              <div className={`p-2.5 rounded-2xl ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' : 'text-white'}`}><tab.icon size={20} /></div>
              <span className={`text-[8px] font-black uppercase tracking-widest mt-1 ${activeTab === tab.id ? 'text-blue-400' : 'text-slate-500'}`}>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-in { animation: fade-in 0.3s ease-out forwards; }
        input[type="date"]::-webkit-calendar-picker-indicator { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
      `}} />
    </div>
  );
};

export default App;