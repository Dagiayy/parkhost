import 'package:flutter_test/flutter_test.dart';
import 'package:park_spot_attendant/main.dart';

void main() {
  testWidgets('Attendant app launch smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const ParkSpotAttendantApp());
    expect(find.text('ATTENDANT GATE PORTAL'), findsOneWidget);
  });
}
