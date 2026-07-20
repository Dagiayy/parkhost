export interface User {
  id: string;
  role: 'DRIVER' | 'OWNER' | 'ADMIN';
  name: string;
}

export interface ParkingSpot {
  id: string;
  ownerId: string;
  address: string;
  pricePerHour: number;
  status: 'AVAILABLE' | 'UNAVAILABLE';
}

export interface Booking {
  id: string;
  driverId: string;
  spotId: string;
  startTime: string;
  endTime: string;
  status: 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}
