export interface Driver {
  id: string;
  name: string;
  phone: string;
  rating: number;
  vehicleType: string;
  vehiclePlate: string;
  avatar: string;
  lat: number;
  lng: number;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
}

export interface Restaurant {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  rating: number;
  deliveryTime: number; // in minutes
  deliveryFee: number;
  image: string;
  items: FoodItem[];
  cuisines: string[];
  lat: number;
  lng: number;
}

export interface CartItem {
  item: FoodItem;
  quantity: number;
}

export type PaymentMethod = 'cash' | 'card' | 'applepay' | 'wallet';

export type OrderStatus = 'placed' | 'confirmed' | 'preparing' | 'on_the_way' | 'arrived' | 'delivered';

export interface Order {
  id: string;
  restaurant: Restaurant;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'unpaid' | 'paid';
  status: OrderStatus;
  driver: Driver | null;
  deliveryAddress: {
    lat: number;
    lng: number;
    addressText: string;
  };
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'driver' | 'system';
  text: string;
  timestamp: string;
}
