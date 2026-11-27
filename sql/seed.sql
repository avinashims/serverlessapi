-- Sample data for hotel_management (run after tables-only.sql / db:init:rds)
-- Safe to re-run: uses fixed UUIDs and INSERT IGNORE

INSERT IGNORE INTO guests (id, first_name, last_name, email, phone) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Arun', 'Kumar', 'arun.kumar@example.com', '+919100000001'),
  ('11111111-1111-1111-1111-111111111102', 'Priya', 'Sharma', 'priya.sharma@example.com', '+919100000002'),
  ('11111111-1111-1111-1111-111111111103', 'John', 'Miller', 'john.miller@example.com', '+14155550100');

INSERT IGNORE INTO rooms (id, room_number, room_type, floor, price_per_night, capacity, status, amenities) VALUES
  ('22222222-2222-2222-2222-222222222201', '101', 'Standard', 1, 2500.00, 2, 'available', '["wifi","ac"]'),
  ('22222222-2222-2222-2222-222222222202', '102', 'Standard', 1, 2500.00, 2, 'available', '["wifi","ac","tv"]'),
  ('22222222-2222-2222-2222-222222222203', '201', 'Deluxe', 2, 4500.00, 3, 'available', '["wifi","ac","tv","minibar"]'),
  ('22222222-2222-2222-2222-222222222204', '301', 'Suite', 3, 8500.00, 4, 'available', '["wifi","ac","tv","minibar","bathtub"]');

INSERT IGNORE INTO bookings (id, guest_id, room_id, check_in, check_out, total_amount, status, notes) VALUES
  (
    '33333333-3333-3333-3333-333333333301',
    '11111111-1111-1111-1111-111111111101',
    '22222222-2222-2222-2222-222222222201',
    DATE_ADD(CURDATE(), INTERVAL 7 DAY),
    DATE_ADD(CURDATE(), INTERVAL 10 DAY),
    7500.00,
    'confirmed',
    'Airport pickup requested'
  );