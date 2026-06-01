/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, Navigation, Compass, Phone, MessageSquare, Clock, CreditCard, 
  Search, ShoppingBag, Plus, Minus, Check, CheckCircle2, User, Bike, 
  DollarSign, X, ChevronRight, Info, Sparkles, Star, Volume2, Lock, Wallet, 
  Send, RefreshCw, AlertTriangle, Moon, Sun, ArrowLeft, Smartphone, Download
} from 'lucide-react';
import { mockRestaurants, mockSuggestedAddresses, mockDrivers, driverQuickReplies } from './data/mockData';
import { Restaurant, FoodItem, CartItem, Order, OrderStatus, PaymentMethod, ChatMessage, Driver } from './types';

// Parallel Exchange Rate for Lebanese Lira to USD
const LBP_RATE = 89500;

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'explore' | 'cart' | 'tracking' | 'wallet'>('explore');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  
  // App Core State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState(mockSuggestedAddresses[0]);
  const [walletBalance, setWalletBalance] = useState<number>(45.00);
  
  // Payment States
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashChangeBill, setCashChangeBill] = useState<string>('لا أحتاج لباقي (صرافة مضبوطة)');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [walletPromoCode, setWalletPromoCode] = useState('');
  
  // Order & Tracking State
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [simSpeed, setSimSpeed] = useState<number>(2); // Multiplier
  const [trafficJam, setTrafficJam] = useState<boolean>(false);
  const [gpsDrift, setGpsDrift] = useState<boolean>(false);
  
  // Live Movement Coordinates for Driver
  const [driverLat, setDriverLat] = useState<number>(33.8905);
  const [driverLng, setDriverLng] = useState<number>(35.4950);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);
  
  // Sound Alerts toggler
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cuisineFilter, setCuisineFilter] = useState<string | null>(null);

  // Toast Notification System State & Controller
  interface AppToast {
    id: string;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    duration?: number;
  }
  const [toasts, setToasts] = useState<AppToast[]>([]);

  const addToast = (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info', duration = 6500) => {
    const id = 'toast_' + Date.now() + Math.random();
    setToasts(prev => [...prev, { id, title, message, type, duration }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  };

  // Observe active order status changes for dynamic toast trigger
  const prevStatusRef = useRef<OrderStatus | null>(null);
  useEffect(() => {
    if (!activeOrder) {
      prevStatusRef.current = null;
      return;
    }
    const currentStatus = activeOrder.status;
    if (prevStatusRef.current !== currentStatus) {
      let toastTitle = '';
      let toastMsg = '';
      let toastType: 'info' | 'success' | 'warning' | 'error' = 'info';

      switch (currentStatus) {
        case 'placed':
          toastTitle = 'تم تسجيل طلبك الجديد! 🛒';
          toastMsg = `طلبك برقم ${activeOrder.id} يمر الآن عبر نظام دروب الذكي.`;
          toastType = 'info';
          break;
        case 'confirmed':
          toastTitle = 'تم تأكيد طلبك بالمطعم 🎉';
          toastMsg = `وافق مطعم ${activeOrder.restaurant.nameAr} على الطلب وجاري المراجعة.`;
          toastType = 'success';
          break;
        case 'preparing':
          toastTitle = 'بدأ تحضير طلبك! 🔥';
          toastMsg = `الطلب الآن في المطبخ يتم تحضيره وتعبئته بعناية فائقة.`;
          toastType = 'info';
          break;
        case 'on_the_way':
          toastTitle = 'طلبك في الطريق إليك! 🏍️';
          toastMsg = `الشريك السائق ${activeOrder.driver?.name || 'دروب'} استلم وجبتك للتو وهو منطلق بالسرعة القصوى باتجاهك!`;
          toastType = 'success';
          break;
        case 'arrived':
          toastTitle = 'وصل مندوب دروب! 👋🚪';
          toastMsg = `سائقنا بانتظارك الآن بالخارج عند مدخل عنوانك المحدّد بالخريطة.`;
          toastType = 'warning';
          break;
        case 'delivered':
          toastTitle = 'تم تسليم الطلب بالسلامة! 🌟';
          toastMsg = `ألف صحة وهنا على قلبك! يسعدنا دائماً خدمتك عبر دروب.`;
          toastType = 'success';
          break;
        default:
          break;
      }

      if (toastTitle) {
        addToast(toastTitle, toastMsg, toastType);
      }
      prevStatusRef.current = currentStatus;
    }
  }, [activeOrder?.status]);

  // Beirut Boundary coordinates for the Interactive Vector GPX Map
  const mapMinLat = 33.8720;
  const mapMaxLat = 33.9180;
  const mapMinLng = 35.4550;
  const mapMaxLng = 35.5450;

  // Convert (Lat, Lng) to Percentage Coordinates on Beirut Map Frame
  const getXY = (lat: number, lng: number) => {
    const x = ((lng - mapMinLng) / (mapMaxLng - mapMinLng)) * 100;
    const y = 100 - (((lat - mapMinLat) / (mapMaxLat - mapMinLat)) * 100);
    return { x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)) };
  };

  // Sound effect simulator helper
  const playAlertSound = (type: 'order' | 'message' | 'success') => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'message') {
        osc.frequency.setValueAtTime(580, audioCtx.currentTime);
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
      } else if (type === 'order') {
        osc.frequency.setValueAtTime(330, audioCtx.currentTime);
        osc.frequency.setValueAtTime(440, audioCtx.currentTime + 0.15);
        osc.frequency.setValueAtTime(660, audioCtx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.45);
      } else if (type === 'success') {
        osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
        osc.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.3); // C6
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
      }
    } catch (e) {
      // AudioContext is not active or blocked
    }
  };

  // Scroll Chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Handle active order GPS tracking updates
  useEffect(() => {
    if (!activeOrder || activeOrder.status === 'placed' || activeOrder.status === 'delivered') return;

    let simulationInterval: any = null;
    const updateRate = 1000; // 1 second updates

    // Target coordinates
    const startLoc = activeOrder.restaurant; // pickup point
    const destLoc = activeOrder.deliveryAddress; // delivery point

    simulationInterval = setInterval(() => {
      setActiveOrder((prevOrder) => {
        if (!prevOrder) return null;

        // Current coordinates of the driver
        let currLat = driverLat;
        let currLng = driverLng;
        let nextStatus = prevOrder.status;

        // Sequence of simulated delivery status
        if (prevOrder.status === 'confirmed') {
          // Confirming order -> Preparing (move driver slowly to restaurant)
          nextStatus = 'preparing';
          // Place driver near the restaurant
          currLat = startLoc.lat - 0.006;
          currLng = startLoc.lng - 0.005;
          setDriverLat(currLat);
          setDriverLng(currLng);

          // System message
          addChatMessage({
            id: 'sys_' + Date.now(),
            sender: 'system',
            text: `تم تأكيد طلبك في ${prevOrder.restaurant.nameAr}! المطعم يقوم بتحضير وجبتك الساخنة الآن.`,
            timestamp: getFormattedTime()
          });
          playAlertSound('order');
        } 
        else if (prevOrder.status === 'preparing') {
          // Prepare for 10s or when the driver reaches restaurant
          const distToRest = Math.hypot(currLat - startLoc.lat, currLng - startLoc.lng);
          if (distToRest > 0.001) {
            // Move toward restaurant
            const step = 0.0015 * simSpeed * (trafficJam ? 0.4 : 1.0);
            currLat += (startLoc.lat - currLat) * step;
            currLng += (startLoc.lng - currLng) * step;
          } else {
            nextStatus = 'on_the_way';
            // Start driver heading to customer
            addChatMessage({
              id: 'sys_' + Date.now(),
              sender: 'system',
              text: `استلم الشريك السائق ${prevOrder.driver?.name} طلبك من المطعم وهو منطلق باتجاهك الآن!`,
              timestamp: getFormattedTime()
            });

            // Delayed automatic driver greeting
            setTimeout(() => {
              addChatMessage({
                id: 'driver_greet',
                sender: 'driver',
                text: 'يسعد أوقاتك يا بطل! استلمت طلبك سخن مغلف وجاهز وتوكلت على الله على عنوانك هلق. 👍🏻🇱🇧',
                timestamp: getFormattedTime()
              });
              playAlertSound('message');
            }, 2500);
          }
          setDriverLat(currLat);
          setDriverLng(currLng);
        } 
        else if (prevOrder.status === 'on_the_way') {
          // Move towards customer location (destLoc)
          const distToCust = Math.hypot(currLat - destLoc.lat, currLng - destLoc.lng);
          
          if (distToCust > 0.0008) {
            const step = 0.12 * simSpeed * (trafficJam ? 0.3 : 1.0);
            // Apply slight random noise if GPS Drift is activated
            const noiseLat = gpsDrift ? (Math.random() - 0.5) * 0.001 : 0;
            const noiseLng = gpsDrift ? (Math.random() - 0.5) * 0.001 : 0;
            
            currLat += (destLoc.lat - currLat) * step + noiseLat;
            currLng += (destLoc.lng - currLng) * step + noiseLng;

            // Trigger mid-way commentary from driver
            if (distToCust < 0.015 && distToCust > 0.010 && !chatMessages.some(m => m.text.includes('الطريق مفتوحة'))) {
              addChatMessage({
                id: 'driver_inter',
                sender: 'driver',
                text: trafficJam 
                  ? 'عجقة سير خانقة عند تقاطع الطرق بس ما تاكل هم عم لاقي مهرب لعيونك 🚦🛵'
                  : 'الحمد لله الطريق رايقة وسالكة هلق، أقل من 5 دقائق وبكون حدك!',
                timestamp: getFormattedTime()
              });
              playAlertSound('message');
            }
          } else {
            nextStatus = 'arrived';
            addChatMessage({
              id: 'sys_' + Date.now(),
              sender: 'system',
              text: 'لقد وصل سائق دروب لعنوانك وهو بانتظارك بالخارج الآن!',
              timestamp: getFormattedTime()
            });
            addChatMessage({
              id: 'driver_arrived',
              sender: 'driver',
              text: 'أنا صرت واقف قدام مدخل البناية يا غالي! ناطرك تنزل تستلم طلبك بصحة وعافية 👋🏻🚪',
              timestamp: getFormattedTime()
            });
            playAlertSound('order');
          }
          setDriverLat(currLat);
          setDriverLng(currLng);
        }

        return {
          ...prevOrder,
          status: nextStatus,
          driver: prevOrder.driver ? {
            ...prevOrder.driver,
            lat: currLat,
            lng: currLng
          } : null
        };
      });
    }, updateRate);

    return () => clearInterval(simulationInterval);
  }, [activeOrder, driverLat, driverLng, simSpeed, trafficJam, gpsDrift]);

  // Helper formatting for time
  const getFormattedTime = () => {
    const d = new Date();
    return d.toLocaleTimeString('ar-LB', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  // Add Chat message
  const addChatMessage = (msg: ChatMessage) => {
    setChatMessages(prev => {
      // Prevent duplicate greets
      if (prev.some(m => m.id === msg.id)) return prev;
      // Trigger a toast notification for non-user real-time sender messages
      if (msg.sender === 'driver') {
        addToast('رسالة جديدة من السائق 💬', msg.text, 'info');
      }
      return [...prev, msg];
    });
  };

  const handleSendMessage = (text: string, sender: 'user' | 'driver' = 'user') => {
    if (!text.trim()) return;
    const newMsg: ChatMessage = {
      id: 'msg_' + Date.now() + Math.random(),
      sender,
      text,
      timestamp: getFormattedTime()
    };
    
    addChatMessage(newMsg);
    if (sender === 'user') {
      setChatInput('');
      playAlertSound('message');

      // Simple Driver Reactive Auto-Response simulating real-time interaction
      setTimeout(() => {
        let reply = '';
        const t = text.toLowerCase();
        if (t.includes('مرحبا') || t.includes('سلام') || t.includes('هلو')) {
          reply = 'يا هلا فيك يا غالي! الله يسعدك ويحفظك 🌸';
        } else if (t.includes('وينك') || t.includes('تأخرت') || t.includes('طول')) {
          reply = 'دقايق قليلة وبكون عندك صرت قريب كتير، الطريق عليها شوية ضغط بس مكمل لعندك!';
        } else if (t.includes('صرف') || t.includes('باقي') || t.includes('مصاري')) {
          reply = 'تكرم عيونك مجهز معي فراطة وصرافة جاهزة للدفع عند الاستلام 👍🏻💵';
        } else if (t.includes('شكرا') || t.includes('يسلمو')) {
          reply = 'هيدا واجبي يا بطل! يسعدني نخدمك بأفضل شكل دائماً ❤️🇱🇧';
        } else if (t.includes('التوم') || t.includes('ثوم') || t.includes('زيادة')) {
          reply = 'طلبتلك من عيوني صوصات إضافية والتوم على الأصول متل ما بتحب!';
        } else {
          reply = 'أبشر يا بطل، رسالتك وصلت وهلق عم ركز بالطريق لعندك لتصل لقمة الدوق سخنة وممتازة!';
        }

        addChatMessage({
          id: 'driver_reply_' + Date.now(),
          sender: 'driver',
          text: reply,
          timestamp: getFormattedTime()
        });
        playAlertSound('message');
      }, 1800);
    }
  };

  // Add to Cart
  const addToCart = (item: FoodItem) => {
    setCart(prev => {
      const idx = prev.findIndex(i => i.item.id === item.id);
      if (idx > -1) {
        const newCart = [...prev];
        newCart[idx].quantity += 1;
        return newCart;
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  // Remove from Cart
  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const idx = prev.findIndex(i => i.item.id === itemId);
      if (idx > -1) {
        const newCart = [...prev];
        if (newCart[idx].quantity > 1) {
          newCart[idx].quantity -= 1;
          return newCart;
        } else {
          return newCart.filter(i => i.item.id !== itemId);
        }
      }
      return prev;
    });
  };

  // Clear Cart
  const clearCart = () => setCart([]);

  // Calculations
  const getSubtotal = () => cart.reduce((sum, item) => sum + (item.item.price * item.quantity), 0);
  const getDeliveryFee = () => selectedRestaurant?.deliveryFee || 3.0;
  const getTotal = () => getSubtotal() + getDeliveryFee();

  // Handle Checkout / Order placement
  const handlePlaceOrder = () => {
    if (!selectedRestaurant || cart.length === 0) return;
    
    const sub = getSubtotal();
    const fee = getDeliveryFee();
    const totalCost = sub + fee;

    // Check if wallet can pay
    if (paymentMethod === 'wallet' && walletBalance < totalCost) {
      addToast('عذراً! الرصيد غير كافٍ ⚠️', 'رصيد محفظة دروب غير كافٍ. يرجى شحن المحفظة من تبويب "محفظتي" أو تغيير طريقة الدفع.', 'error');
      return;
    }

    if (paymentMethod === 'wallet') {
      setWalletBalance(prev => prev - totalCost);
    }

    // Pick a driver randomly
    const chosenDriver = mockDrivers[Math.floor(Math.random() * mockDrivers.length)];
    
    // Set map starting values for driver based on restaurant coordinates
    setDriverLat(selectedRestaurant.lat - 0.008);
    setDriverLng(selectedRestaurant.lng - 0.007);

    const newOrder: Order = {
      id: 'DRB-' + Math.floor(100000 + Math.random() * 900000),
      restaurant: selectedRestaurant,
      items: [...cart],
      subtotal: sub,
      deliveryFee: fee,
      total: totalCost,
      paymentMethod,
      paymentStatus: paymentMethod === 'cash' ? 'unpaid' : 'paid',
      status: 'placed',
      driver: chosenDriver,
      deliveryAddress: {
        lat: selectedAddress.lat,
        lng: selectedAddress.lng,
        addressText: selectedAddress.addressText
      },
      createdAt: getFormattedTime()
    };

    setActiveOrder(newOrder);
    setCart([]);
    setChatMessages([
      {
        id: 'sys_init',
        sender: 'system',
        text: `تم استلام طلبك رقم ${newOrder.id} بنجاح لدى دروب. جاري تحويله للمطعم للمباشرة بالتحضير.`,
        timestamp: getFormattedTime()
      }
    ]);
    setActiveTab('tracking');
    playAlertSound('success');

    // Smooth status change to preparing after 3 seconds
    setTimeout(() => {
      setActiveOrder(prev => {
        if (prev && prev.status === 'placed') {
          return { ...prev, status: 'confirmed' };
        }
        return prev;
      });
    }, 3000);
  };

  const handleSimulateFinish = () => {
    if (!activeOrder) return;
    setActiveOrder(prev => {
      if (!prev) return null;
      addChatMessage({
        id: 'sys_deliv',
        sender: 'system',
        text: 'ألف صحة وهنا! تم تمثيل تسليم الطلب بنجاح عبر شركة دروب للتوصيل الذكي في لبنان.',
        timestamp: getFormattedTime()
      });
      playAlertSound('success');
      return { ...prev, status: 'delivered', paymentStatus: 'paid' };
    });
  };

  // Topup Droob Wallet
  const handlePromoTopup = (e: React.FormEvent) => {
    e.preventDefault();
    if (walletPromoCode.toUpperCase() === 'DROOB50' || walletPromoCode.toUpperCase() === 'LEBANON') {
      setWalletBalance(prev => prev + 50);
      addToast('تم شحن المحفظة بنجاح! 💳', 'تهانينا! تم تفعيل قسيمة دروب وشحن محفظتك بـ $50.00 إضافية بنجاح.', 'success');
      setWalletPromoCode('');
      playAlertSound('success');
    } else {
      addToast('رمز القسيمة غير صالح ❌', 'رمز القسيمة غير صالح. جرب الرموز المعتمدة: "DROOB50" أو "LEBANON" للحصول على رصيد مجاني للمحاكاة.', 'error');
    }
  };

  // Filter restaurants list
  const filteredRestaurants = mockRestaurants.filter(r => {
    const matchesSearch = r.nameAr.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.cuisines.some(c => c.includes(searchQuery));
    
    const matchesCuisine = cuisineFilter ? r.cuisines.includes(cuisineFilter) : true;
    return matchesSearch && matchesCuisine;
  });

  // Extract all unique cuisines for badges filter
  const allCuisines = Array.from(new Set(mockRestaurants.flatMap(r => r.cuisines)));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-200 selection:text-emerald-900" dir="rtl">
      
      {/* Dynamic Master Banner Brand - Cedar Green Concept */}
      <header className="bg-emerald-900 text-white shadow-xl sticky top-0 z-50 transition-all border-b border-emerald-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap justify-between items-center gap-4">
          
          {/* Logo Brand "Droob" */}
          <div className="flex items-center space-x-3 space-x-reverse" id="droob-brand">
            <div className="bg-emerald-400 text-emerald-950 p-2.5 rounded-2xl shadow-lg ring-4 ring-emerald-950 flex items-center justify-center animate-pulse">
              <Compass className="w-6 h-6 rotate-12" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black tracking-tight font-sans text-emerald-400">دُروب</span>
                <span className="text-sm bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">DROOB</span>
              </div>
              <p className="text-[10px] text-emerald-300 tracking-wide font-medium">نظام التتبع والتموضع اللبناني الذكي GPS</p>
            </div>
          </div>

          {/* Quick Stats: Dynamic LBP conversion for realism */}
          <div className="hidden md:flex items-center space-x-5 space-x-reverse text-xs bg-emerald-950/60 py-2 px-4 rounded-xl border border-emerald-800/80">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-emerald-300 font-bold">بث حي من لبنان 🇱🇧</span>
            </div>
            <div className="h-4 w-px bg-emerald-800"></div>
            <div>
              <span className="text-slate-400 text-[10px]">سعر الصرف المعتمد:</span> <strong className="text-emerald-400">1$ = {LBP_RATE.toLocaleString()} ل.ل</strong>
            </div>
          </div>

          {/* Quick Tabs Menu */}
          <div className="flex items-center gap-1.5 bg-emerald-950/40 p-1 rounded-xl">
            <button 
              id="tab-btn-explore"
              onClick={() => { setActiveTab('explore'); setSelectedRestaurant(null); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'explore' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-emerald-800/40'}`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>المطاعم</span>
            </button>
            <button 
              id="tab-btn-cart"
              onClick={() => setActiveTab('cart')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 relative ${activeTab === 'cart' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-emerald-800/40'}`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>السلة</span>
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -left-1.5 bg-rose-500 text-white text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center ring-2 ring-emerald-900">
                  {cart.reduce((sum, c) => sum + c.quantity, 0)}
                </span>
              )}
            </button>
            <button 
              id="tab-btn-tracking"
              onClick={() => setActiveTab('tracking')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 relative ${activeTab === 'tracking' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-emerald-800/40'}`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>تتبع التوصيل</span>
              {activeOrder && activeOrder.status !== 'delivered' && (
                <span className="absolute -top-1.5 -left-1.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-emerald-900 animate-ping"></span>
              )}
            </button>
            <button 
              id="tab-btn-wallet"
              onClick={() => setActiveTab('wallet')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === 'wallet' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-emerald-800/40'}`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>محفظتي</span>
              <span className="text-[10px] text-emerald-300 font-bold hidden sm:inline">(${walletBalance.toFixed(1)})</span>
            </button>
          </div>

          {/* Play Store Instant Download Badge */}
          <button
            onClick={() => {
              setIsDownloadModalOpen(true);
              playAlertSound('success');
            }}
            className="px-3.5 py-1.5 rounded-full text-xs font-black bg-slate-950 text-amber-450 hover:bg-slate-900 transition-all flex items-center gap-1.5 border border-amber-400/30 cursor-pointer shadow"
          >
            <Smartphone className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="text-amber-400">تنزيل التطبيق 📱</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* VIEW 1: Explore & Restaurants / Ordering */}
        {activeTab === 'explore' && !selectedRestaurant && (
          <div className="space-y-6">
            
            {/* Interactive Location/GPS Target Customizer */}
            <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100 relative overflow-hidden" id="gps-picker-section">
              <div className="absolute top-0 left-0 bg-emerald-500 text-white text-xs font-extrabold px-3 py-1 rounded-br-2xl flex items-center gap-1">
                <Compass className="w-3 h-3 animate-spin" />
                <span>نظام التحديد الذاتي النشط</span>
              </div>
              
              <h2 className="text-lg font-black text-slate-800 mb-2 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600 animate-bounce" />
                <span>مكان التسليم الفعلي في لـبـنـان</span>
              </h2>
              
              <p className="text-slate-500 text-xs mb-4">
                اختر عنوانك من العناوين الشائعة في بيروت وجبل لبنان، وسيتم توجيه الخريطة ومسار التوصيل والوقت دقيقاً وفق الحساب الجغرافي:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {mockSuggestedAddresses.map((addr) => {
                  const isSelected = selectedAddress.addressText === addr.addressText;
                  return (
                    <button
                      key={addr.addressText}
                      onClick={() => {
                        setSelectedAddress(addr);
                        playAlertSound('message');
                      }}
                      className={`text-right p-3.5 rounded-2xl text-xs transition-all border flex flex-col justify-between gap-2 cursor-pointer ${
                        isSelected 
                          ? 'bg-emerald-50 border-emerald-500 shadow-md ring-1 ring-emerald-500/40' 
                          : 'bg-slate-50 hover:bg-slate-100 hover:border-slate-300 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <MapPin className={`w-4 h-4 shrink-0 transition-colors mt-0.5 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span className={`font-semibold leading-relaxed ${isSelected ? 'text-emerald-950 font-black' : 'text-slate-600'}`}>
                          {addr.addressText}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-200/50 pt-2 font-mono">
                        <span>خط العرض: {addr.lat.toFixed(4)}</span>
                        <span>شمالاً: {addr.lng.toFixed(4)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Promo alert */}
            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-5 rounded-3xl shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
              <div className="absolute right-1/3 -top-10 opacity-10 font-black text-9xl">DROOB</div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-white/20 text-white font-bold text-[10px] uppercase px-2 py-0.5 rounded-full border border-white/30">جديد في بيروت!</span>
                  <span className="text-xs text-yellow-300 flex items-center gap-0.5"><Sparkles className="w-3.5 h-3.5 fill-yellow-300" /> عرض خاص</span>
                </div>
                <h3 className="text-xl font-extrabold text-white">جرّب دروب برصيد محاكاة مجاني 50 دولار!</h3>
                <p className="text-slate-100 text-xs">استخدم الكود <strong className="underline decoration-yellow-400 underline-offset-4 text-emerald-200 font-mono">DROOB50</strong> في صفحة المحفظة لشحن حسابك فوراً.</p>
              </div>
              <button 
                onClick={() => setActiveTab('wallet')}
                className="bg-emerald-950 text-emerald-100 font-extrabold px-5 py-2.5 rounded-xl text-xs hover:bg-emerald-900 hover:text-white transition-all cursor-pointer shadow-md shrink-0"
              >
                اشحن محفظتي هلق
              </button>
            </div>

            {/* Play Store & Mobile App integration Banner */}
            <div className="bg-white rounded-3xl p-5 border border-slate-150 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden" id="playstore-download-banner">
              <div className="flex items-center gap-4">
                <div className="bg-amber-50 text-amber-600 p-4 rounded-2xl shrink-0 hidden sm:flex items-center justify-center border border-amber-100">
                  <Smartphone className="w-8 h-8 text-amber-500 animate-pulse" />
                </div>
                <div className="space-y-1 text-right">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="bg-emerald-100 text-emerald-800 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full border border-emerald-200">النسخة الرسمية 5.0 ✨</span>
                    <span className="bg-amber-100 text-amber-800 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" /> 4.9 في المتجر
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900">نزّل تطبيق دروب من Google Play Store</h3>
                  <p className="text-slate-500 text-xs">احصل على تنبيهات حية لحظية فائقة السرعة مع تتبع دقيق للخارطة المحلية واستهلاك مخفض للغاية للبيانات والبطارية في لبنان.</p>
                </div>
              </div>
              
              <button 
                onClick={() => {
                  setIsDownloadModalOpen(true);
                  playAlertSound('success');
                }}
                className="w-full md:w-auto bg-amber-400 hover:bg-amber-500 text-slate-950 px-6 py-3 rounded-2xl text-xs font-black transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 shrink-0 border border-amber-300"
              >
                <Download className="w-4 h-4" />
                <span>تحميل التطبيق الآن</span>
              </button>
            </div>

            {/* Title / Search & Filter Section */}
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-black text-slate-950">اكتشف المطاعم ومذاقات دروب 🍔🇱🇧</h2>
                  <p className="text-slate-500 text-xs">أسرع خدمة رصد وتوصيل مع تتبع GPS مباشر بلحظته في لبنان</p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full md:w-80">
                  <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="ابحث عن شاورما، برجر، فلافل، فتوش..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-4 pr-10 py-2.5 bg-white rounded-xl text-xs border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-medium transition-all"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="absolute left-3 top-3 text-slate-400 hover:text-slate-600">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Cuisine category Filter badges */}
              <div className="flex flex-wrap gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setCuisineFilter(null)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${!cuisineFilter ? 'bg-emerald-950 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
                >
                  الكل
                </button>
                {allCuisines.map((cuisine) => (
                  <button
                    key={cuisine}
                    onClick={() => setCuisineFilter(cuisineFilter === cuisine ? null : cuisine)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${cuisineFilter === cuisine ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
                  >
                    {cuisine}
                  </button>
                ))}
              </div>
            </div>

            {/* Restaurants Grid List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredRestaurants.length > 0 ? (
                filteredRestaurants.map((restaurant) => (
                  <div 
                    key={restaurant.id}
                    id={`restaurant-card-${restaurant.id}`}
                    className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-lg border border-slate-100 transition-all flex flex-col group h-full hover:-translate-y-1"
                  >
                    {/* Restaurant Banner Cover */}
                    <div className="relative h-44 overflow-hidden bg-slate-100 shrink-0">
                      <img 
                        src={restaurant.image} 
                        alt={restaurant.nameAr}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/10 to-transparent"></div>
                      <div className="absolute bottom-3 right-3 text-white">
                        <span className="text bg-emerald-500 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">شريك معتمد</span>
                        <h4 className="text-sm font-black mt-1">{restaurant.nameAr}</h4>
                      </div>
                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm shadow-md rounded-xl py-1 px-2.5 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="text-xs text-slate-900 font-extrabold">{restaurant.rating}</span>
                      </div>
                    </div>

                    {/* Description and Info */}
                    <div className="p-4 flex-grow flex flex-col justify-between space-y-3">
                      <p className="text-slate-500 text-[11px] leading-relaxed">
                        {restaurant.descriptionAr}
                      </p>

                      <div className="flex flex-wrap gap-1">
                        {restaurant.cuisines.map(c => (
                          <span key={c} className="text-[10px] text-emerald-800 bg-emerald-50 font-bold px-2 py-0.5 rounded-full border border-emerald-100">
                            {c}
                          </span>
                        ))}
                      </div>

                      {/* Distance / Fee Information */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{restaurant.deliveryTime} دقيقة</span>
                        </div>
                        <div className="flex items-center gap-1 font-semibold text-emerald-700">
                          <Bike className="w-3.5 h-3.5 text-emerald-500 animate-wiggle" />
                          <span>رسوم: ${restaurant.deliveryFee.toFixed(2)}</span>
                          <span className="text-[10px] text-slate-400 font-normal">({(restaurant.deliveryFee * LBP_RATE).toLocaleString()} ل.ل)</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedRestaurant(restaurant);
                          playAlertSound('message');
                        }}
                        className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-600 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <span>تصفح المنيو واطلب</span>
                        <ChevronRight className="w-4 h-4 rotate-180" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full bg-slate-100 text-slate-500 text-center py-10 rounded-3xl border border-dashed border-slate-300">
                  <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-2 animate-bounce" />
                  <p className="text-sm font-bold">عذراً! لم نجد أي طابق بحث لمطاعم " {searchQuery} " حالياً.</p>
                  <button onClick={() => { setSearchQuery(''); setCuisineFilter(null); }} className="text-xs text-emerald-600 underline font-extrabold mt-2 hover:text-emerald-800">إعادة تعيين مرشحات البحث</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 1.2: Restaurant Details / Menu Cards */}
        {activeTab === 'explore' && selectedRestaurant && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Navigation back and cover */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setSelectedRestaurant(null)}
                className="bg-white hover:bg-slate-100 text-slate-800 p-2.5 rounded-xl border border-slate-200 transition-all cursor-pointer flex items-center justify-center"
              >
                <ArrowLeft className="w-4 h-4 ml-1" />
                <span className="text-xs font-bold">العودة للمطاعم</span>
              </button>
              <div className="h-5 w-px bg-slate-300 mx-1"></div>
              <span className="text-xs text-slate-400">أنت تتصفح: <strong className="text-slate-800">{selectedRestaurant.nameAr}</strong></span>
            </div>

            {/* Restaurant Giant card */}
            <div className="bg-white rounded-3xl overflow-hidden shadow-md border border-slate-100 md:flex">
              <div className="md:w-1/3 relative h-48 md:h-auto bg-slate-100 shrink-0">
                <img src={selectedRestaurant.image} alt={selectedRestaurant.nameAr} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-950/80 via-slate-900/10 to-transparent"></div>
              </div>
              <div className="p-6 md:w-2/3 space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-emerald-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full">درايفر دروب سريع 🛵</span>
                    <span className="text-xs text-slate-400 flex items-center font-mono"><MapPin className="w-3 h-3 ml-0.5 text-rose-500" /> {selectedRestaurant.lat.toFixed(4)}, {selectedRestaurant.lng.toFixed(4)}</span>
                  </div>
                  <h2 className="text-2xl font-black text-slate-950 mt-1">{selectedRestaurant.nameAr}</h2>
                  <p className="text-slate-500 text-xs italic mt-0.5">{selectedRestaurant.name}</p>
                </div>

                <p className="text-slate-600 text-xs leading-relaxed max-w-2xl">
                  {selectedRestaurant.descriptionAr}
                </p>

                <div className="grid grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-2xl max-w-md border border-slate-100 text-center text-xs text-slate-600">
                  <div>
                    <span className="text-[10px] text-slate-400 block">التقييم العام</span>
                    <strong className="text-sm font-black text-amber-500 flex items-center justify-center gap-0.5"><Star className="w-3.5 h-3.5 fill-amber-500" /> {selectedRestaurant.rating}</strong>
                  </div>
                  <div className="border-x border-slate-200">
                    <span className="text-[10px] text-slate-400 block">خدمة التغليف والتوصيل</span>
                    <strong className="text-sm font-black text-slate-800">{selectedRestaurant.deliveryTime} دقيقة</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">رسوم دروب الثابتة</span>
                    <strong className="text-sm font-black text-emerald-700">${selectedRestaurant.deliveryFee} <span className="text-[10px] text-slate-400 font-normal">({(selectedRestaurant.deliveryFee * LBP_RATE).toLocaleString()} ل.ل)</span></strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Menu Items lists arranged by categories */}
            <div>
              <h3 className="text-xl font-black text-emerald-950 mb-4 pb-2 border-b border-slate-200">الأطعمة ووجبات دروب الشهيرة:</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {selectedRestaurant.items.map((item) => {
                  const cartQty = cart.find(c => c.item.id === item.id)?.quantity || 0;
                  return (
                    <div 
                      key={item.id}
                      className="bg-white p-4 rounded-3xl shadow-sm border border-slate-150/80 hover:border-emerald-600/30 transition-all flex justify-between gap-4 group"
                    >
                      <div className="flex-grow flex flex-col justify-between space-y-2">
                        <div>
                          <span className="bg-slate-100 text-slate-600 font-semibold text-[10px] px-2 py-0.5 rounded-full">{item.category}</span>
                          <h4 className="text-base font-black text-slate-900 mt-1">{item.name}</h4>
                          <p className="text-slate-500 text-xs leading-relaxed mt-1">{item.description}</p>
                        </div>

                        {/* Price and Add Control */}
                        <div className="flex items-center gap-3.5">
                          <div>
                            <span className="text-lg font-black text-emerald-800">${item.price.toFixed(2)}</span>
                            <span className="text-[10px] text-slate-400 font-semibold block">({(item.price * LBP_RATE).toLocaleString()} ل.ل)</span>
                          </div>

                          {/* Numeric Quantity Toggle */}
                          <div className="flex items-center gap-2.5 bg-slate-100 p-1 rounded-xl">
                            {cartQty > 0 ? (
                              <>
                                <button 
                                  onClick={() => { removeFromCart(item.id); playAlertSound('message'); }}
                                  className="bg-white text-slate-700 hover:bg-slate-200 w-7 h-7 rounded-lg flex items-center justify-center font-bold transition-all cursor-pointer shadow-sm"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs text-slate-900 font-black min-w-4 text-center">{cartQty}</span>
                                <button 
                                  onClick={() => { addToCart(item); playAlertSound('message'); }}
                                  className="bg-emerald-600 text-white hover:bg-emerald-700 w-7 h-7 rounded-lg flex items-center justify-center font-bold transition-all cursor-pointer shadow-sm"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => { addToCart(item); playAlertSound('message'); }}
                                className="bg-slate-900 hover:bg-emerald-600 text-white text-[11px] font-bold px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>إضافة للسلة</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Small visual of the meal */}
                      <div className="w-24 h-24 rounded-2xl bg-slate-50 shrink-0 overflow-hidden border border-slate-100">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick checkout bar floating if items in cart */}
            {cart.length > 0 && (
              <div className="bg-emerald-950 p-4 rounded-3xl text-white shadow-xl flex items-center justify-between gap-4 animate-slideUp">
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-500 p-2 rounded-xl text-white">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-emerald-300">سلتك تحتوي على <strong className="text-white font-extrabold">{cart.reduce((sum, c) => sum + c.quantity, 0)} وجبات</strong></p>
                    <span className="text-base font-black text-emerald-400">المجموع: ${getTotal().toFixed(2)} <span className="text-xs text-emerald-200 font-normal">({(getTotal() * LBP_RATE).toLocaleString()} ل.ل)</span></span>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('cart')}
                  className="bg-emerald-400 text-emerald-950 hover:bg-emerald-300 font-black px-6 py-3 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <span>استكمال الطلب والدفع</span>
                  <ChevronRight className="w-4 h-4 rotate-180" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: CART & CHECKOUT PAGE */}
        {activeTab === 'cart' && (
          <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100 animate-fadeIn" id="cart-checkout-flow">
            <h2 className="text-2xl font-black text-slate-900 border-b border-slate-150 pb-3 mb-6 flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-emerald-600" />
              <span>مراجعة الطلب وبوابة الدفع الآمنة لدى دروب</span>
            </h2>

            {cart.length > 0 && selectedRestaurant ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Right side: Items details to pay */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm text-slate-400 font-bold mb-3 uppercase tracking-wider">تفاصيل محل الطلب والوجبات:</h3>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 flex items-center gap-3 mb-4">
                      <img src={selectedRestaurant.image} alt={selectedRestaurant.nameAr} className="w-14 h-14 object-cover rounded-xl" />
                      <div>
                        <strong className="text-sm font-black text-slate-800">{selectedRestaurant.nameAr}</strong>
                        <p className="text-slate-400 text-[10px] mt-0.5">التوصيل إلى: {selectedAddress.addressText}</p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {cart.map((cartItem) => (
                        <div key={cartItem.item.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="bg-emerald-900 text-emerald-100 w-5.5 h-5.5 rounded-lg flex items-center justify-center font-bold">{cartItem.quantity}x</span>
                            <div>
                              <strong className="text-slate-800">{cartItem.item.name}</strong>
                              <span className="text-[10px] text-slate-400 block">{cartItem.item.category}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-extrabold text-slate-900 block">${(cartItem.item.price * cartItem.quantity).toFixed(2)}</span>
                            <span className="text-[9px] text-slate-400">({((cartItem.item.price * cartItem.quantity) * LBP_RATE).toLocaleString()} ل.ل)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary Pricing card */}
                  <div className="bg-emerald-950 p-5 rounded-2xl text-white space-y-3.5">
                    <h4 className="text-xs text-emerald-300 font-extrabold uppercase tracking-wide">ملخص حساب الفاتورة (بتمويل مزدوج):</h4>
                    
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-300">حساب المأكولات الفرعي:</span>
                        <span>${getSubtotal().toFixed(2)} ({(getSubtotal() * LBP_RATE).toLocaleString()} ل.ل)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-300">رسوم التوصيل لدروب:</span>
                        <span>${getDeliveryFee().toFixed(2)} ({(getDeliveryFee() * LBP_RATE).toLocaleString()} ل.ل)</span>
                      </div>
                      <div className="h-px bg-emerald-800 my-2"></div>
                      <div className="flex justify-between items-baseline pt-1">
                        <strong className="text-sm text-emerald-200">الصافي الإجمالي المطلوب:</strong>
                        <div className="text-right">
                          <strong className="text-xl font-black text-white block">${getTotal().toFixed(2)}</strong>
                          <span className="text-xs text-emerald-300 font-bold">({(getTotal() * LBP_RATE).toLocaleString()} ليرة لبنانية)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Left side: Intelligent Payment methods with styled widgets */}
                <div className="space-y-6 lg:border-r lg:border-slate-100 lg:pr-8">
                  <div>
                    <h3 className="text-sm text-slate-400 font-bold mb-3 uppercase tracking-wider">شكل وطريقة الدفع المعتمدة:</h3>
                    
                    {/* Method Selector Tabs */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => { setPaymentMethod('cash'); playAlertSound('message'); }}
                        className={`p-3 rounded-xl border-2 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${paymentMethod === 'cash' ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-slate-50 border-slate-200 text-slate-500'}`}
                      >
                        <DollarSign className="w-4 h-4" />
                        <span>كاش عند الاستلام</span>
                      </button>

                      <button
                        onClick={() => { setPaymentMethod('wallet'); playAlertSound('message'); }}
                        className={`p-3 rounded-xl border-2 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${paymentMethod === 'wallet' ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-slate-50 border-slate-200 text-slate-500'}`}
                      >
                        <Wallet className="w-4 h-4" />
                        <span>محفظة دروب الذكية</span>
                      </button>

                      <button
                        onClick={() => { setPaymentMethod('card'); playAlertSound('message'); }}
                        className={`p-3 rounded-xl border-2 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${paymentMethod === 'card' ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-slate-50 border-slate-200 text-slate-500'}`}
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>بطاقة الائتمان</span>
                      </button>

                      <button
                        onClick={() => { setPaymentMethod('applepay'); playAlertSound('message'); }}
                        className={`p-3 rounded-xl border-2 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${paymentMethod === 'applepay' ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-slate-50 border-slate-200 text-slate-500'}`}
                      >
                        <Lock className="w-4 h-4 text-amber-600" />
                        <span>Apple Pay</span>
                      </button>
                    </div>
                  </div>

                  {/* UI Dynamic based on method chosen */}
                  {paymentMethod === 'cash' && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 animate-fadeIn">
                      <div className="flex gap-2 items-start text-xs text-amber-800">
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                        <p className="leading-relaxed">
                          نظام الكاش في لبنان يدعم الدفع بالدولار أو بالليرة اللبنانية حسب سعر الصرف الحالي. يرجى توضيح صرافة ورقة الدفع حتى يستعد السائق بجلب الصرافة الكافية لك:
                        </p>
                      </div>
                      
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1.5">ما فئة العملة التي ستقوم بالدفع بها؟</label>
                        <select 
                          value={cashChangeBill}
                          onChange={(e) => setCashChangeBill(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="لا أحتاج لباقي (صرافة مضبوطة)">لا أحتاج لباقي (صرافة مضبوطة)</option>
                          <option value="ورقة $10 دولار - أحتاج لباقي">ورقة $10 دولار - أحتاج لباقي</option>
                          <option value="ورقة $20 دولار - أحتاج لباقي">ورقة $20 دولار - أحتاج لباقي</option>
                          <option value="ورقة $50 دولار - أحتاج لباقي">ورقة $50 دولار - أحتاج لباقي</option>
                          <option value="ورقة $100 دولار - أحتاج لباقي">ورقة $100 دولار - أحتاج لباقي</option>
                          <option value="فئة 1,000,000 ل.ل - أحتاج لباقي">فئة 1,000,000 ل.ل - أحتاج لباقي</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'wallet' && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 animate-fadeIn">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">رصيدك المتاح حالياً:</span>
                        <strong className="text-emerald-700 text-base font-black">${walletBalance.toFixed(2)}</strong>
                      </div>
                      <div className="h-2 bg-slate-250 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500" 
                          style={{ width: `${Math.min(100, (walletBalance / getTotal()) * 100)}%` }}
                        ></div>
                      </div>

                      {walletBalance < getTotal() ? (
                        <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-start gap-1.5 border border-red-150">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <p>
                            رصيدك غير كافٍ لدفع قيمة الطلب (${getTotal().toFixed(2)}). يرجى تعبئة رصيدك من تبويب المحفظة أو تحديد طريقة دفع كاش.
                          </p>
                        </div>
                      ) : (
                        <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-[11px] flex items-center gap-1.5 border border-emerald-150">
                          <Check className="w-4 h-4 text-emerald-600 font-black shrink-0" />
                          <span>الرصيد يغطي الطلب بالكامل وسيتم الحسم تلقائياً عند التأكيد!</span>
                        </div>
                      )}
                    </div>
                  )}

                  {paymentMethod === 'card' && (
                    <div className="space-y-4 animate-fadeIn">
                      
                      {/* Virtual Card simulation */}
                      <div 
                        onClick={() => setIsCardFlipped(!isCardFlipped)}
                        className="bg-gradient-to-br from-emerald-800 to-slate-900 rounded-2xl p-5 text-white shadow-md relative h-40 overflow-hidden cursor-pointer transform hover:scale-[1.02] duration-300 select-none border border-emerald-700"
                      >
                        <div className="absolute top-2 left-3 text-[10px] text-emerald-400/80 font-mono tracking-widest">VISA / SECURE DROOB NET</div>
                        
                        {!isCardFlipped ? (
                          <div className="h-full flex flex-col justify-between pt-4">
                            <div className="bg-yellow-400 w-11 h-8 rounded-lg opacity-80 shadow-inner"></div>
                            
                            <div>
                              <div className="text-sm font-mono tracking-widest">{cardNumber || '•••• •••• •••• ••••'}</div>
                              <div className="flex justify-between items-end mt-2 text-xs">
                                <span className="font-semibold block truncate max-w-[120px] uppercase">{cardName || 'اسم حامل البطاقة'}</span>
                                <span className="font-mono text-[10px]">{cardExpiry || 'MM/YY'}</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="h-full flex flex-col justify-between pt-2">
                            <div className="bg-slate-800 h-9 -mx-5 mt-2"></div>
                            <div className="flex justify-end pr-5 mt-2">
                              <div className="bg-white text-emerald-950 font-mono text-center text-xs py-1 px-3 rounded-md font-extrabold shadow-inner max-w-[50px]">
                                {cardCvv || 'CVV'}
                              </div>
                            </div>
                            <div className="text-[9px] text-emerald-400">شريك الدفع الذكي لدى دروب لبنان. انقر للقلب.</div>
                          </div>
                        )}
                      </div>

                      {/* Card form inputs */}
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="col-span-2">
                          <label className="block text-slate-500 font-semibold mb-1 text-[11px]">اسم حامل البطاقة</label>
                          <input 
                            type="text" 
                            placeholder="MOHAMMAD SAAB"
                            value={cardName}
                            onChange={(e) => setCardName(e.target.value.toUpperCase())}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <label className="block text-slate-500 font-semibold mb-1 text-[11px]">رقم البطاقة</label>
                          <input 
                            type="text" 
                            placeholder="4000 1234 5678 9010"
                            maxLength={19}
                            value={cardNumber}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                              setCardNumber(val);
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-500 font-semibold mb-1 text-[11px]">تاريخ الانتهاء</label>
                          <input 
                            type="text" 
                            placeholder="MM/YY"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-500 font-semibold mb-1 text-[11px]">رمز الأمان CVV</label>
                          <input 
                            type="password" 
                            placeholder="•••"
                            maxLength={3}
                            value={cardCvv}
                            onFocus={() => setIsCardFlipped(true)}
                            onBlur={() => setIsCardFlipped(false)}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'applepay' && (
                    <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 animate-fadeIn border border-slate-800">
                      <div className="w-12 h-12 bg-white text-black p-2 rounded-xl flex items-center justify-center font-bold font-sans">
                         Pay
                      </div>
                      <div>
                        <strong className="text-sm block">الدفع الآمن بلمسة واحدة عبر Apple Pay</strong>
                        <p className="text-[10px] text-slate-400 mt-1 max-w-xs leading-relaxed">
                          سيتم تشغيل البصمة أو ميزة التوثيق بالوجه (FaceID) تلقائياً بمجرد النقر على زر "تأكيد الطلب" في الأسفل بشكل فوري وآمن.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Place Order CTA Button */}
                  <button
                    onClick={handlePlaceOrder}
                    disabled={paymentMethod === 'wallet' && walletBalance < getTotal()}
                    className={`w-full py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer ${
                      paymentMethod === 'wallet' && walletBalance < getTotal()
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>تأكيد وإرسال الطلب عبر دروب (دفع: {paymentMethod === 'cash' ? 'كاش عند التوصيل' : paymentMethod === 'wallet' ? 'محفظة' : paymentMethod === 'applepay' ? 'Apple Pay' : 'بطاقة'})</span>
                  </button>

                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      جميع العمليات المالية مشفرة ومحمية بنسبة 100% بموجب نظام أمان دروب لبلاد الشام وسائر لبنان.
                    </span>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-12 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                <ShoppingBag className="w-14 h-14 text-slate-300 mx-auto mb-3 animate-pulse" />
                <h3 className="text-base font-black text-slate-700">سلتك حالياً فارغة!</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">تصفح المطاعم الكلاسيكية اللبنانية كـ "بربار" أو "كبابجي" لإضافة الوجبات ومتابعة التوصيل اللحظي.</p>
                <button 
                  onClick={() => setActiveTab('explore')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md cursor-pointer mt-4"
                >
                  تصفح المطاعم الشهيرة
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: WALLET & PROMOS PAGE */}
        {activeTab === 'wallet' && (
          <div className="bg-white rounded-3xl p-6 shadow-md border border-slate-100 max-w-xl mx-auto space-y-6 animate-fadeIn" id="droob-wallet-panel">
            <h2 className="text-2xl font-black text-slate-900 border-b border-slate-150 pb-3 flex items-center gap-2">
              <Wallet className="w-6 h-6 text-emerald-600" />
              <span>محفظة دروب الرقمية | Droob Pay</span>
            </h2>

            {/* Wallet Graphic Card */}
            <div className="bg-gradient-to-tr from-teal-900 to-emerald-700 text-white rounded-3xl p-6 shadow-lg relative overflow-hidden">
              <div className="absolute right-1/4 -bottom-10 opacity-10 font-bold text-9xl">PAY</div>
              
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-emerald-300 font-extrabold tracking-widest block">الرصيد المتاح حالياً</span>
                  <strong className="text-3xl sm:text-4xl font-black block text-white">${walletBalance.toFixed(2)}</strong>
                  <span className="text-[11px] text-emerald-100 font-semibold block">يعادل تقريباً: {(walletBalance * LBP_RATE).toLocaleString()} ليرة لبنانية</span>
                </div>
                
                <span className="bg-white/20 text-white font-extrabold text-[10px] px-2.5 py-1 rounded-xl border border-white/30 tracking-tight">
                  عضو ومستخدم دروب بريميوم
                </span>
              </div>

              <div className="mt-8 border-t border-emerald-800/80 pt-4 flex justify-between items-center text-[10.5px] text-emerald-200">
                <span>تاريخ الترقية والتنشيط: 2026</span>
                <span className="flex items-center gap-1 font-mono text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400"></span> مؤمن بنظام دروب للمدفوعات
                </span>
              </div>
            </div>

            {/* Promo Topup Section */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
              <div>
                <h4 className="text-xs font-black text-slate-800 flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-emerald-600 animate-spin" />
                  <span>تفعيل كوبون وقسيمة شحن مجانية:</span>
                </h4>
                <p className="text-slate-500 text-[10.5px] leading-relaxed mt-1">
                  لتسهيل تجربة ومحاكاة التوصيل والدفع في دروب لبنان، أدخل أكواد القسائر المتوفرة لدينا مثل <strong className="font-bold font-mono bg-emerald-100 text-emerald-800 px-1 py-0.5 rounded">DROOB50</strong> أو <strong className="font-bold font-mono bg-emerald-100 text-emerald-800 px-1 py-0.5 rounded">LEBANON</strong> للحصول على 50$ رصيد هدية فوري.
                </p>
              </div>

              <form onSubmit={handlePromoTopup} className="flex gap-2.5">
                <input
                  type="text"
                  placeholder="أدخل رمز الكوبون (مثال: DROOB50)"
                  value={walletPromoCode}
                  onChange={(e) => setWalletPromoCode(e.target.value)}
                  className="flex-grow bg-white border border-slate-250 text-xs rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase font-mono font-bold"
                />
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  تفعيل الشحن
                </button>
              </form>
            </div>

            {/* Quick Balance Topups to test custom ranges */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold text-slate-500">منح رصيد محاكاة سريع (نقرة واحدة):</h4>
              <div className="grid grid-cols-3 gap-2">
                {[10, 25, 100].map((val) => (
                  <button
                    key={val}
                    onClick={() => {
                      setWalletBalance(prev => prev + val);
                      playAlertSound('success');
                    }}
                    className="p-2.5 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-500 text-xs text-slate-700 hover:text-emerald-950 font-bold border border-slate-200 rounded-xl transition-all cursor-pointer text-center"
                  >
                    + ${val} دولار
                  </button>
                ))}
              </div>
            </div>

            {/* Historical list */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800">السجل المالي الأخير للمحفظة:</h4>
              <div className="bg-slate-50 text-slate-400 text-center py-4 rounded-xl text-xs border border-dashed border-slate-200">
                لا توجد عمليات مالية خارجية سابقة. رصيدك المتاح جاهز للاستخدام في دفع الفواتير.
              </div>
            </div>
          </div>
        )}

        {/* VIEW 4: LIVE ORDER GPS TRACKING WORKSPACE */}
        {activeTab === 'tracking' && (
          <div className="space-y-6 animate-fadeIn" id="gps-tracking-view-workspace">
            
            {activeOrder ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Main visual GPS Beirut Map Container */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-white rounded-3xl p-4 shadow-md border border-slate-100 flex flex-col space-y-4">
                    
                    {/* Header bar of satellite GPS control on map state */}
                    <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-block h-2 bg-rose-500 rounded-full w-2 animate-ping"></span>
                          <strong className="text-sm font-black text-slate-900">رصد GPS الحي والتموضع لبلاد الشام (لبنان)</strong>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium">يتلقى إحداثيات السائق الحالية خطوط الطول والعرض بالتأكيد الفوري.</p>
                      </div>

                      {/* Controls Buttons */}
                      <div className="flex flex-wrap gap-2 text-xs">
                        {/* Speed up toggle */}
                        <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 font-bold px-1">السرعة:</span>
                          {[1, 2, 5, 10].map(speed => (
                            <button
                              key={speed}
                              onClick={() => { setSimSpeed(speed); playAlertSound('message'); }}
                              className={`w-7 h-7 rounded-lg text-[10px] font-black transition-all flex items-center justify-center cursor-pointer ${simSpeed === speed ? 'bg-emerald-600 text-white' : 'hover:bg-slate-200 text-slate-600'}`}
                            >
                              {speed}x
                            </button>
                          ))}
                        </div>

                        {/* Traffic simulate */}
                        <button
                          onClick={() => { setTrafficJam(!trafficJam); playAlertSound('message'); }}
                          className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1 transition-all border cursor-pointer text-[10px] ${trafficJam ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'}`}
                        >
                          <AlertTriangle className={`w-3.5 h-3.5 ${trafficJam ? 'text-amber-600 animate-bounce' : 'text-slate-400'}`} />
                          <span>أزمة سير خانقة {trafficJam ? 'نشطة' : 'متوقفة'}</span>
                        </button>

                        {/* GPS Drift simulate */}
                        <button
                          onClick={() => { setGpsDrift(!gpsDrift); playAlertSound('message'); }}
                          className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1 transition-all border cursor-pointer text-[10px] ${gpsDrift ? 'bg-red-50 text-red-800 border-red-300' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'}`}
                        >
                          <Compass className={`w-3.5 h-3.5 ${gpsDrift ? 'text-red-500 animate-spin' : 'text-slate-400'}`} />
                          <span>انحراف تشويش نظام GPS {gpsDrift ? 'نشط' : 'متوقف'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Vector Interactive Geo-referenced Beirut Map Frame */}
                    <div className="relative w-full aspect-[4/3] sm:aspect-[16/9] bg-[#e3ecf5] rounded-3xl overflow-hidden shadow-inner border border-slate-300 select-none">
                      
                      {/* Grid overlay for spatial design */}
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.03)_1px,transparent_1px)] bg-[size:25px_25px] pointer-events-none"></div>

                      {/* Map Landmark Overlay Visuals */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                        
                        {/* 1. Mediterranean Coast Line of Beirut (Beirut Peninsula / Ras Beirut / St. George Bay) */}
                        {/* Filled water area represents the sea to the west (right coordinates are land, left is sea, since sea is west in Lebanon) */}
                        <path 
                          d="M -10 -10 
                             L 30 -10 
                             Q 40 10 32 25 
                             Q 20 40 40 50
                             Q 48 55 45 68
                             Q 40 75 50 82
                             Q 58 87 55 110
                             L -10 110 Z" 
                          fill="#c5e2f6" 
                          stroke="#a0cbeb" 
                          strokeWidth="0.8" 
                        />

                        {/* Jounieh Bay Up North-East */}
                        <path 
                          d="M 60 -10
                             Q 80 5 70 15
                             Q 60 22 75 35
                             L 110 35 L 110 -10 Z"
                          fill="#c5e2f6" 
                          stroke="#a0cbeb" 
                          strokeWidth="0.8" 
                        />

                        {/* 2. Main Drawn Highways networks of Beirut */}
                        {/* Paris Avenue / Corniche */}
                        <path d="M 12 35 Q 22 35 28 32 Q 35 30 38 18 Q 44 14 55 16" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
                        
                        {/* Salim Salam Highway going South */}
                        <path d="M 38 25 L 35 45 Q 38 65 35 95" fill="none" stroke="#f1f5f9" strokeWidth="1.5" />
                        <path d="M 38 25 L 35 45 Q 38 65 35 95" fill="none" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 3" />

                        {/* Ring Highway and Charles Helou Highway (Beirut Port to Jounieh) */}
                        <path d="M 32 30 Q 50 35 60 25 T 80 15 T 100 10" fill="none" stroke="#f1f5f9" strokeWidth="2.0" />
                        <path d="M 32 30 Q 50 35 60 25 T 80 15 T 100 10" fill="none" stroke="#f59e0b" strokeWidth="0.8" strokeDasharray="2 2" />

                        {/* Damascus Road to Mountains */}
                        <path d="M 45 35 Q 52 55 70 70 T 95 90" fill="none" stroke="#f1f5f9" strokeWidth="1.5" />
                        <path d="M 45 35 Q 52 55 70 70 T 95 90" fill="none" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="4 2" />

                        {/* Hamra Street */}
                        <path d="M 15 32 L 28 32" fill="none" stroke="#ffffff" strokeWidth="1.5" />

                        {/* 3. Dotted Route trail path from active Restaurant to Selected Address */}
                        {activeOrder && (
                          <line 
                            x1={getXY(activeOrder.restaurant.lat, activeOrder.restaurant.lng).x} 
                            y1={getXY(activeOrder.restaurant.lat, activeOrder.restaurant.lng).y} 
                            x2={getXY(activeOrder.deliveryAddress.lat, activeOrder.deliveryAddress.lng).x} 
                            y2={getXY(activeOrder.deliveryAddress.lat, activeOrder.deliveryAddress.lng).y} 
                            stroke="#10b981" 
                            strokeWidth="1.5" 
                            strokeDasharray="4 4" 
                            className="animate-pulse"
                          />
                        )}

                        {/* Current Driver's route completed polyline */}
                        {activeOrder && (
                          <line 
                            x1={getXY(activeOrder.restaurant.lat, activeOrder.restaurant.lng).x} 
                            y1={getXY(activeOrder.restaurant.lat, activeOrder.restaurant.lng).y} 
                            x2={getXY(driverLat, driverLng).x} 
                            y2={getXY(driverLat, driverLng).y} 
                            stroke="#0ea5e9" 
                            strokeWidth="2.0" 
                          />
                        )}
                      </svg>

                      {/* Map Legends labels inside the water body */}
                      <div className="absolute top-8 left-6 text-[10px] text-sky-700/80 font-black tracking-widest select-none">
                        البحر الأبيض المتوسط
                        <div className="text-[9px] text-sky-650/60 font-semibold uppercase font-mono">St. George Bay (Beirut Sea)</div>
                      </div>

                      <div className="absolute bottom-6 left-6 text-[9px] text-sky-700/60 font-bold max-w-[100px]" dir="rtl">
                        🪨 صخرة الروشة الشهيرة
                      </div>

                      <div className="absolute top-18 right-24 text-[9.5px] text-emerald-900/65 font-bold leading-none text-right">
                        أشرفية (ساسين) 🏢
                        <span className="text-[8px] text-slate-400 block font-normal">Sassine Ashrafieh</span>
                      </div>

                      <div className="absolute top-26 left-32 text-[9.5px] text-emerald-930/80 font-extrabold" dir="ltr">
                        📍 Hamra Street
                      </div>

                      {/* Geo pins markers plotted down live coordinates */}

                      {/* A. Restaurant Point Pin */}
                      <div 
                        className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all z-20 group"
                        style={{
                          left: `${getXY(activeOrder.restaurant.lat, activeOrder.restaurant.lng).x}%`,
                          top: `${getXY(activeOrder.restaurant.lat, activeOrder.restaurant.lng).y}%`
                        }}
                      >
                        <div className="bg-amber-500 text-white rounded-full p-1.5 shadow-lg relative border border-white ring-4 ring-amber-500/30 flex items-center justify-center animate-bounce">
                          <ShoppingBag className="w-3 px-0 h-3" />
                        </div>
                        <div className="absolute -bottom-8 right-1/2 transform translate-x-1/2 bg-slate-900 text-white px-2 py-0.5 rounded-md text-[9px] font-black truncate max-w-[100px] shadow-md">
                          {activeOrder.restaurant.nameAr.split('|')[0]}
                        </div>
                      </div>

                      {/* B. Customer Position Pin */}
                      <div 
                        className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all z-20"
                        style={{
                          left: `${getXY(activeOrder.deliveryAddress.lat, activeOrder.deliveryAddress.lng).x}%`,
                          top: `${getXY(activeOrder.deliveryAddress.lat, activeOrder.deliveryAddress.lng).y}%`
                        }}
                      >
                        <div className="bg-rose-600 text-white rounded-full p-1.5 shadow-lg relative border border-white ring-4 ring-rose-600/30 flex items-center justify-center">
                          <User className="w-3 h-3" />
                        </div>
                        <div className="absolute -bottom-8 right-1/2 transform translate-x-1/2 bg-slate-900 text-white px-2 py-0.5 rounded-md text-[9px] font-black whitespace-nowrap shadow-md">
                          موقعي (التسليم)
                        </div>
                      </div>

                      {/* C. Live Driver Position Pin */}
                      <div 
                        className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-1000 ease-out z-30"
                        style={{
                          left: `${getXY(driverLat, driverLng).x}%`,
                          top: `${getXY(driverLat, driverLng).y}%`
                        }}
                      >
                        <div className="bg-sky-500 text-white rounded-full p-2 shadow-lg relative border-2 border-white ring-4 ring-sky-500/40 flex items-center justify-center">
                          <span className="text-sm select-none">{activeOrder.driver?.avatar || '🛵'}</span>
                          <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white text-[8px] font-extrabold w-3.5 h-3.5 rounded-full flex items-center justify-center shadow-md animate-ping"></span>
                        </div>
                        <div className="absolute -top-8 right-1/2 transform translate-x-1/2 bg-sky-950 text-white px-2 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap shadow-md flex items-center gap-1 border border-sky-800">
                          <Bike className="w-2.5 h-2.5" />
                          <span>السائق: {activeOrder.driver?.name.split(' ')[0]}</span>
                        </div>
                      </div>

                    </div>

                    {/* Live GPS Drift/Telemetry logs panel inside the workspace */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-150">
                      <div>
                        <span className="text-[10px] text-slate-400 block">إحداثيات السائق خط العرض</span>
                        <strong className="font-mono text-slate-700">{driverLat.toFixed(5)}° N</strong>
                      </div>
                      <div className="border-r border-slate-200 pr-2">
                        <span className="text-[10px] text-slate-400 block">إحداثيات خط الطول</span>
                        <strong className="font-mono text-slate-700">{driverLng.toFixed(5)}° E</strong>
                      </div>
                      <div className="border-r border-slate-200 pr-2">
                        <span className="text-[10px] text-slate-400 block">قوة إشارة القمر الصناعي</span>
                        <strong className="text-emerald-600 flex items-center gap-1 font-mono">
                          <span className="bg-emerald-500 w-1.5 h-1.5 rounded-full animate-ping"></span>
                          <span>99% (ممتاز)</span>
                        </strong>
                      </div>
                      <div className="border-r border-slate-200 pr-2">
                        <span className="text-[10px] text-slate-400 block">انحراف مسار الرياح</span>
                        <strong className="font-mono text-slate-700">{gpsDrift ? '± 0.0015 (عشوائي)' : 'صـفـر (معتدل)'}</strong>
                      </div>
                    </div>

                  </div>

                  {/* Manual Controls for testing the app easily */}
                  <div className="bg-emerald-50/50 p-4 rounded-3xl border border-emerald-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="space-y-0.5">
                      <strong className="text-xs font-black text-emerald-950 block">مجموعة أدوات تحكم المطورين والمحاكاة:</strong>
                      <p className="text-[10.5px] text-emerald-800 leading-normal">
                        يمكنك تسريع التوصيل، أو إنهاء محاكاة الرحلة وتوصيل الوجبة للمنزل مباشرة بنقرة واحدة لتفقد حالة الدفع النهائية وتجربة التطبيق بدون انتظار.
                      </p>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto shrink-0">
                      {activeOrder.status !== 'delivered' && (
                        <button
                          onClick={handleSimulateFinish}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-md flex items-center gap-1.5 w-full justify-center"
                        >
                          <Check className="w-4 h-4 font-black" />
                          <span>توصيل وتسليم فوري (تلقائي)</span>
                        </button>
                      )}
                      
                      <button
                        onClick={() => {
                          // Restart the order simulation
                          setDriverLat(activeOrder.restaurant.lat - 0.008);
                          setDriverLng(activeOrder.restaurant.lng - 0.007);
                          setActiveOrder(prev => prev ? { ...prev, status: 'confirmed' } : null);
                          playAlertSound('order');
                        }}
                        className="bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 transition-all cursor-pointer flex items-center gap-1 justify-center whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>إعادة تشغيل المحاكاة</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Order Metadata & Rider Chat details sidebar */}
                <div className="space-y-6">
                  
                  {/* Status checklist and Info indicator */}
                  <div className="bg-white rounded-3xl p-5 shadow-md border border-slate-100 space-y-4">
                    
                    {/* Time & ETA box */}
                    <div className="bg-emerald-950 p-4 rounded-2xl text-white flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-emerald-300 uppercase block font-semibold">مؤقت الوصول المقدر ETA</span>
                        <strong className="text-xl font-bold tracking-tight block">
                          {activeOrder.status === 'placed' && 'بانتظار التأكيد...'}
                          {activeOrder.status === 'confirmed' && 'الاستعداد للمطعم...'}
                          {activeOrder.status === 'preparing' && 'تحضير الطلب بالفرن...'}
                          {activeOrder.status === 'on_the_way' && (trafficJam ? 'قريب جداً (عجقة) ~9 د' : 'في طريفه إليك ~4 د')}
                          {activeOrder.status === 'arrived' && 'وصل الآن! 🚪'}
                          {activeOrder.status === 'delivered' && 'تم التسليم بالسلامة! ❤️'}
                        </strong>
                      </div>
                      <div className="bg-emerald-500 text-emerald-950 p-2 rounded-xl animate-pulse">
                        <Clock className="w-5 h-5" />
                      </div>
                    </div>

                    {/* Timeline with status indicators */}
                    <div className="space-y-4 relative pr-4">
                      {/* Vertical line indicator */}
                      <div className="absolute right-[21px] top-4 bottom-4 w-0.5 bg-slate-200"></div>

                      {/* Step 1: Placed */}
                      <div className="flex items-start gap-3 relative">
                        <div className={`w-4 h-4 rounded-full border-2 bg-white z-10 shrink-0 mt-1 flex items-center justify-center ${activeOrder.status !== 'placed' ? 'border-emerald-600 bg-emerald-500' : 'border-slate-350 bg-slate-300'}`}>
                          {activeOrder.status !== 'placed' && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <strong className="text-xs font-black block text-slate-800">تقديم الطلب بنجاح</strong>
                          <span className="text-[10px] text-slate-400 block">رقم المعاملة: {activeOrder.id} ({activeOrder.createdAt})</span>
                        </div>
                      </div>

                      {/* Step 2: Preparing */}
                      <div className="flex items-start gap-3 relative">
                        <div className={`w-4 h-4 rounded-full border-2 bg-white z-10 shrink-0 mt-1 flex items-center justify-center ${['preparing', 'on_the_way', 'arrived', 'delivered'].includes(activeOrder.status) ? 'border-emerald-650 bg-emerald-500' : 'border-slate-300 bg-slate-100'}`}>
                          {['preparing', 'on_the_way', 'arrived', 'delivered'].includes(activeOrder.status) && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <strong className="text-xs font-black block text-slate-800">تحضير وتجهيز الطعام</strong>
                          <span className="text-[10px] text-slate-400 block">{['placed', 'confirmed'].includes(activeOrder.status) ? 'بانتظار استلام الشيف...' : 'تم التحضير والتعبئة بعلم الجودة'}</span>
                        </div>
                      </div>

                      {/* Step 3: On The Way */}
                      <div className="flex items-start gap-3 relative">
                        <div className={`w-4 h-4 rounded-full border-2 bg-white z-10 shrink-0 mt-1 flex items-center justify-center ${['on_the_way', 'arrived', 'delivered'].includes(activeOrder.status) ? 'border-emerald-650 bg-emerald-500' : 'border-slate-300 bg-slate-100'}`}>
                          {['on_the_way', 'arrived', 'delivered'].includes(activeOrder.status) && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <strong className="text-xs font-black block text-slate-800">السائق يبث موقعه (على الطريق)</strong>
                          <span className="text-[10px] text-slate-400 block">يمكنك تتبع موقعه بدقة على خريطتنا اللبنانية GPS</span>
                        </div>
                      </div>

                      {/* Step 4: Arrived */}
                      <div className="flex items-start gap-3 relative">
                        <div className={`w-4 h-4 rounded-full border-2 bg-white z-10 shrink-0 mt-1 flex items-center justify-center ${['arrived', 'delivered'].includes(activeOrder.status) ? 'border-emerald-650 bg-emerald-500' : 'border-slate-300 bg-slate-100'}`}>
                          {['arrived', 'delivered'].includes(activeOrder.status) && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <strong className="text-xs font-black block text-slate-800">الوصول لباب المنزل</strong>
                          <span className="text-[10px] text-slate-400 block">{activeOrder.status === 'arrived' ? 'السائق متواجد الآن بانتظارك!' : 'مرحلة أخيرة.'}</span>
                        </div>
                      </div>

                      {/* Step 5: Delivered */}
                      <div className="flex items-start gap-3 relative">
                        <div className={`w-4 h-4 rounded-full border-2 bg-white z-10 shrink-0 mt-1 flex items-center justify-center ${activeOrder.status === 'delivered' ? 'border-emerald-650 bg-emerald-500' : 'border-slate-300 bg-slate-100'}`}>
                          {activeOrder.status === 'delivered' && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <strong className="text-xs font-black block text-slate-800">تم الاستلام بصحة وعافية</strong>
                          <span className="text-[10px] text-slate-400 block">يسعدنا أن تكون دروب دائماً خيارك الأوثق في لبنان</span>
                        </div>
                      </div>
                    </div>

                    {/* Driver details badge & Call options */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-11 h-11 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-2xl shadow-sm">
                          {activeOrder.driver?.avatar}
                        </div>
                        <div>
                          <strong className="text-slate-800 block">{activeOrder.driver?.name}</strong>
                          <span className="text-[10px] text-slate-400 block font-semibold">{activeOrder.driver?.vehicleType} • {activeOrder.driver?.vehiclePlate}</span>
                          <span className="text-[10px] text-amber-500 font-bold flex items-center gap-0.5"><Star className="w-3 h-3 fill-amber-500" /> {activeOrder.driver?.rating}</span>
                        </div>
                      </div>
                      
                      <div className="flex gap-1.5 shrink-0">
                        <a 
                          href={`tel:${activeOrder.driver?.phone}`}
                          className="bg-white hover:bg-slate-100 p-2.5 rounded-xl border border-slate-200 transition-all cursor-pointer text-slate-700 hover:text-slate-900 flex items-center justify-center shadow-sm"
                          title="اتصال بالسائق"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      </div>
                    </div>

                  </div>

                  {/* CHAT INTERACTIVE SPACE WITH DRIVER */}
                  <div className="bg-white rounded-3xl p-5 shadow-md border border-slate-100 space-y-4 flex flex-col h-[350px]">
                    
                    {/* Chat header */}
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2 shrink-0">
                      <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <MessageSquare className="w-4.5 h-4.5 text-emerald-600 animate-wiggle" />
                        <span>دردشة مباشرة مع شريك التوصيل</span>
                      </span>
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded-full border border-emerald-100">
                        مفتوح الآن
                      </span>
                    </div>

                    {/* Messages rendering block */}
                    <div className="flex-grow overflow-y-auto space-y-3.5 pr-1 text-xs">
                      {chatMessages.map((msg) => {
                        const isUser = msg.sender === 'user';
                        const isSystem = msg.sender === 'system';

                        if (isSystem) {
                          return (
                            <div key={msg.id} className="text-center bg-slate-50 text-slate-500 text-[10px] py-1.5 px-3 rounded-xl border border-slate-100 leading-normal max-w-[90%] mx-auto">
                              {msg.text}
                              <span className="block text-[8px] text-slate-400 font-mono mt-0.5">{msg.timestamp}</span>
                            </div>
                          );
                        }

                        return (
                          <div key={msg.id} className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}>
                            <div className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${isUser ? 'bg-slate-900 text-white rounded-tr-none' : 'bg-emerald-50 text-emerald-950 rounded-tl-none border border-emerald-100'}`}>
                              <p className="font-semibold text-xs">{msg.text}</p>
                            </div>
                            <span className="text-[8.5px] text-slate-400 mt-1 font-mono">{msg.timestamp}</span>
                          </div>
                        );
                      })}
                      <div ref={chatBottomRef} />
                    </div>

                    {/* Quick Replies Dialect Lebanese presets */}
                    <div className="shrink-0 space-y-1.5 pt-2 border-t border-slate-100">
                      <span className="text-[9.5px] font-bold text-slate-400 block">ردود سريعة بلهجة لبنانية للتواصل السريع:</span>
                      <div className="flex gap-1 overflow-x-auto pb-1 max-w-full">
                        {driverQuickReplies.slice(0, 4).map((reply, index) => (
                          <button
                            key={index}
                            onClick={() => handleSendMessage(reply)}
                            className="bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-900 text-[9.5px] font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-300 transition-all cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {reply}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Input message form */}
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage(chatInput);
                      }}
                      className="flex gap-2 shrink-0 pt-1"
                    >
                      <input
                        type="text"
                        placeholder="اكتب رسالتك للسائق طوني/شادي..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="flex-grow bg-slate-100 border border-slate-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
                      />
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center shadow-md grow-0 shrink-0"
                      >
                        <Send className="w-4.5 h-4.5" />
                      </button>
                    </form>

                  </div>

                </div>

              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-3xl border border-slate-150 shadow-sm max-w-xl mx-auto space-y-4">
                <Navigation className="w-16 h-16 text-slate-300 mx-auto mb-2 animate-bounce" />
                <h3 className="text-lg font-black text-slate-800">ليست هناك طلبيات نشطة قيد الرصد هلق!</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  لم تشرع في أي عملية تسليم توصيل بعد. توجه نحو صفحة المطاعم، ثم اختر وجبتك وثبت عنوان البيت، لتتمكن من رصد حركة السائق على خريطة GPS والدردشة معه مباشرة.
                </p>
                <button
                  onClick={() => setActiveTab('explore')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-6 py-3 rounded-xl shadow-md transition-all cursor-pointer inline-block"
                >
                  تصفح وجبات لبنان لطلبها هلق
                </button>
              </div>
            )}
          </div>
        )}

      </main>

      {/* FOOTER CO-OPERATION WITH BRAND */}
      <footer className="bg-slate-900 text-white mt-12 py-8 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="bg-emerald-500 text-slate-900 p-2 rounded-xl">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-base font-black text-emerald-400 block">دروب | DROOB</strong>
                <span className="text-[10px] text-slate-400 block">تطبيق التوصيل اللبناني ومحاكاة GPS والمدفوعات الذكية 🇱🇧</span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-[11px] text-slate-300">
              <span className="hover:text-emerald-400 transition-colors cursor-pointer">الشروط والأحكام</span>
              <span className="h-4 w-px bg-slate-800"></span>
              <span className="hover:text-emerald-400 transition-colors cursor-pointer">سياسة خصوصية البيانات</span>
              <span className="h-4 w-px bg-slate-800"></span>
              <span className="hover:text-emerald-400 transition-colors cursor-pointer">بوابة الدعم الفني لدروب</span>
            </div>
            
          </div>

          <div className="h-px bg-slate-800"></div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-2.5 text-[10px] text-slate-500 text-center">
            <p>© {new Date().getFullYear()} شركة دروب المحدودة للتكنولوجيا والتوصيل الذكي. جميع الحقوق محفوظة.</p>
            <p className="flex items-center gap-1">
              أنت متصل عبر التطبيق الذكي الخرائط في لبنان • الرياض/بيروت ومحيطهما.
            </p>
          </div>
        </div>
      </footer>

      {/* Dynamic Floating Toast Notifications Portal (Corner of the Screen) */}
      <div 
        id="droob-toasts-container" 
        className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-3 max-w-[360px] w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            id={`toast-${toast.id}`}
            className={`pointer-events-auto p-4 rounded-2xl shadow-2xl border flex gap-3.5 items-start transition-all duration-300 transform translate-y-0 animate-slideUp text-right ${
              toast.type === 'success' ? 'bg-emerald-50/95 backdrop-blur-md border-emerald-200 text-emerald-950' :
              toast.type === 'warning' ? 'bg-amber-50/95 backdrop-blur-md border-amber-200 text-amber-950' :
              toast.type === 'error' ? 'bg-rose-50/95 backdrop-blur-md border-rose-200 text-rose-950' :
              'bg-slate-900/95 backdrop-blur-md border-slate-700 text-white shadow-2xl'
            }`}
            dir="rtl"
          >
            {/* Type Icon */}
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 animate-pulse" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-600 animate-bounce" />}
              {toast.type === 'error' && <Info className="w-5 h-5 text-rose-600" />}
              {toast.type === 'info' && <Compass className="w-5 h-5 text-emerald-400 animate-spin-slow rotate-12" />}
            </div>

            {/* Message Body */}
            <div className="flex-grow space-y-1">
              <h4 className={`text-xs font-black tracking-tight ${
                toast.type === 'info' ? 'text-emerald-400' : 'text-slate-900 font-extrabold'
              }`}>
                {toast.title}
              </h4>
              <p className={`text-[11px] leading-relaxed font-semibold ${
                toast.type === 'info' ? 'text-slate-200' : 'text-slate-600'
              }`}>
                {toast.message}
              </p>
            </div>

            {/* Close Button */}
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className={`p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                toast.type === 'info' ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-150'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Play Store & App Store Download Modal */}
      {isDownloadModalOpen && (
        <div 
          id="playstore-modal-overlay"
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[10000] flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsDownloadModalOpen(false)}
        >
          <div 
            id="playstore-modal-content"
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl relative border border-slate-100 flex flex-col popup-animation text-right"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Green Pattern */}
            <div className="bg-emerald-900 p-6 text-white relative">
              <button 
                onClick={() => setIsDownloadModalOpen(false)}
                className="absolute top-4 left-4 text-emerald-300 hover:text-white p-2 rounded-xl hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="flex items-center gap-3">
                <div className="bg-emerald-400 text-slate-950 p-2.5 rounded-xl shadow-md flex items-center justify-center">
                  <Smartphone className="w-6 h-6 text-emerald-950 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">تنزيل تطبيق دروب 🇱🇧</h3>
                  <p className="text-[11px] text-emerald-300">نظام الرصد والملاحة والتوصيل الذكي اللبناني</p>
                </div>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-6">
              
              {/* Google Play & App Store Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* 1. Google Play Store */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 transition-all flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-xs text-slate-800">Google Play</span>
                      <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded-full font-bold">موثوق ✔</span>
                    </div>
                    <div className="flex items-center gap-0.5 mt-1.5 text-amber-500">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span className="text-[10px] text-slate-500 mr-1">(4.9)</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">الحجم: 18 ميجابايت • يدعم جميع أجهزة Android</p>
                  </div>
                  
                  <button 
                    onClick={() => {
                      addToast('جاري التحميل... 📥', 'بدء محاكاة تنزيل ملف APK للهاتف المحمول من متجر Google Play بنجاح!', 'success');
                      playAlertSound('success');
                    }}
                    className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-black text-xs py-2.5 rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل APK للـ Android</span>
                  </button>
                </div>

                {/* 2. Apple App Store */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 transition-all flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-xs text-slate-800">App Store</span>
                      <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded-full font-bold">iOS متوافق</span>
                    </div>
                    <div className="flex items-center gap-0.5 mt-1.5 text-amber-500">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span className="text-[10px] text-slate-500 mr-1">(4.9)</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">الحجم: 22 ميجابايت • يتطلب iOS 14.0 فما فوق</p>
                  </div>
                  
                  <button 
                    onClick={() => {
                      addToast('تثبيت سريع قيد التشغيل 📲', 'جاري إعداد رابط محاكاة تنزيل دروب لهواتف الآيفون (iOS Package)!', 'info');
                      playAlertSound('order');
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل لأجهزة iPhone</span>
                  </button>
                </div>

              </div>

              {/* PWA Direct Installation Guide with Phone Layout Integration */}
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-[11px] leading-relaxed text-emerald-950 space-y-2">
                <strong className="text-emerald-900 text-xs block font-black">⚡ الميزة الذكية: تثبيت فوري كـ تطبيق تقدمي (PWA)</strong>
                <p>
                  ليس عليك الانتقال للمتجر بل يمكنك تشغيل محاكاة دروب كـ تطبيق كامل وحفظ بيانات محفظتك وعناوينك في لبنان مباشرة من متصفحك:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-600 font-semibold pt-1">
                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-200/40">
                    <span className="text-emerald-800 font-extrabold block mb-1">على هواتف Android (Chrome):</span>
                    اضغط على زر الخيارات <strong className="text-slate-900">⋮</strong> بالمتصفح، ثم اختر <strong className="text-emerald-700">"تثبيت التطبيق / Install App"</strong>.
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-200/40">
                    <span className="text-emerald-800 font-extrabold block mb-1">على هواتف iPhone (Safari):</span>
                    اضغط على أيقونة المشاركة <strong className="text-slate-900">Sharing</strong> بالأسفل، ثم اختر <strong className="text-emerald-700">"إضافة للشاشة الرئيسية / Add to Home Screen"</strong>.
                  </div>
                </div>
              </div>

              {/* Live QR Code Preview to scan with real smartphone camera */}
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-150">
                <div className="bg-white p-2 rounded-xl shadow-inner border border-slate-200 flex-shrink-0 flex items-center justify-center">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&color=065f46&data=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : 'https://ais-pre-i363ogw3tknzqf4lrqncuc-123924427298.europe-west2.run.app')}`}
                    alt="Droob App QR Code"
                    id="droob-real-qrcode-img"
                    className="w-24 h-24 select-none"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="space-y-1 text-center sm:text-right">
                  <strong className="text-xs text-slate-800 block">امسح الكاميرا للتجربة المباشرة 📸</strong>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    وجه كاميرا هاتفك المحمول لقراءة الكود المباشر للتنقل الفوري والتتبع اللحظي الفعلي على هاتفك. سيعمل جهازك بكفاءة وسرعة خيالية تدعم GPS الفعلي من بيروت وحولها.
                  </p>
                </div>
              </div>

            </div>

            {/* Footer containing legal status info */}
            <div className="bg-slate-900 p-4 text-center text-[10px] text-slate-400 border-t border-slate-800">
              تطبيق دروب مصنف كمشروع ريادي ذكي لعام {new Date().getFullYear()} لخدمات النقل الذاتي في الجمهورية اللبنانية.
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}
