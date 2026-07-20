import 'package:latlong2/latlong.dart';

class ParkingSpot {
  final String id;
  final String title;
  final String address;
  final LatLng location;
  final double pricePerHour;
  final double distance;
  final int walkingTimeMins;
  final String spotType;
  final double rating;
  final int reviewCount;
  final List<String> amenities;
  final List<String> imageUrls;
  final bool isAvailable;

  const ParkingSpot({
    required this.id,
    required this.title,
    required this.address,
    required this.location,
    required this.pricePerHour,
    required this.distance,
    required this.walkingTimeMins,
    required this.spotType,
    required this.rating,
    required this.reviewCount,
    required this.amenities,
    required this.imageUrls,
    this.isAvailable = true,
  });
}

class MockData {
  static const LatLng userLocation = LatLng(37.7749, -122.4194); // SF Coordinates

  static final List<ParkingSpot> spots = [
    const ParkingSpot(
      id: '1',
      title: 'Parking Lot 4B - Downtown',
      address: '123 Main St, San Francisco',
      location: LatLng(37.7755, -122.4180),
      pricePerHour: 4.0,
      distance: 0.2,
      walkingTimeMins: 5,
      spotType: 'Garage',
      rating: 4.8,
      reviewCount: 124,
      isAvailable: true,
      amenities: ['CCTV', 'Paved', 'EV Plug', 'Covered'],
      imageUrls: [
        'https://images.unsplash.com/photo-1590674899484-d5640e854abe?q=80&w=600&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?q=80&w=600&auto=format&fit=crop',
      ],
    ),
    const ParkingSpot(
      id: '2',
      title: 'Private Driveway - Near Market',
      address: '456 Market St, San Francisco',
      location: LatLng(37.7730, -122.4210),
      pricePerHour: 3.0,
      distance: 0.4,
      walkingTimeMins: 8,
      spotType: 'Driveway',
      rating: 4.5,
      reviewCount: 42,
      isAvailable: true,
      amenities: ['Paved', 'Lit'],
      imageUrls: [
        'https://images.unsplash.com/photo-1604061986761-d9d0cc41b0d1?q=80&w=600&auto=format&fit=crop',
      ],
    ),
    const ParkingSpot(
      id: '3',
      title: 'Premium Covered Garage',
      address: '789 Mission St, San Francisco',
      location: LatLng(37.7760, -122.4205),
      pricePerHour: 7.0,
      distance: 0.3,
      walkingTimeMins: 6,
      spotType: 'Garage',
      rating: 4.9,
      reviewCount: 256,
      isAvailable: false,
      amenities: ['CCTV', 'Paved', 'Covered', 'Security', 'EV Plug'],
      imageUrls: [
        'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?q=80&w=600&auto=format&fit=crop',
      ],
    ),
    const ParkingSpot(
      id: '4',
      title: 'Alleyway Spot',
      address: '101 Alley Way, San Francisco',
      location: LatLng(37.7740, -122.4170),
      pricePerHour: 5.0,
      distance: 0.1,
      walkingTimeMins: 3,
      spotType: 'Lot',
      rating: 4.2,
      reviewCount: 18,
      isAvailable: true,
      amenities: ['Unpaved'],
      imageUrls: [
        'https://images.unsplash.com/photo-1590674899484-d5640e854abe?q=80&w=600&auto=format&fit=crop',
      ],
    ),
  ];
}
