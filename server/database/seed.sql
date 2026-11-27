-- ============================================================================
-- Design Forge — Curated Problem Seed Data
-- ============================================================================

USE design_forge;

INSERT INTO problems (id, slug, title, description, difficulty, category, requirements, constraints, evaluation_rubrics)
VALUES
(
  'prob-001',
  'parking-lot-system',
  'Design a Multi-Floor Parking Lot System',
  'Design an automated multi-level parking lot system supporting different vehicle types, automated spot assignment, dynamic hourly fee calculation, and concurrent entry/exit gates.',
  'MEDIUM',
  'OBJECT_ORIENTED_DESIGN',
  JSON_ARRAY(
    'Support multiple vehicle types: Motorcycle, Car, Van, Electric Car, and Truck.',
    'Support multiple parking spot types: Compact, Regular, Large, and EV Charging Spot.',
    'Automatically allocate the nearest available spot upon vehicle entry.',
    'Generate an entry ticket with entry time, vehicle plate, and assigned spot ID.',
    'Support payment processing at exit with hourly rate policies.',
    'Provide real-time display of available spots per floor and type.'
  ),
  JSON_ARRAY(
    'Thread-safety: multiple vehicles entering or exiting concurrently must not be assigned the same spot.',
    'Extensibility: new spot types or pricing algorithms should not require modifying core spot allocation logic (Open/Closed Principle).'
  ),
  JSON_ARRAY(
    'Requirement understanding and completeness',
    'Class responsibilities (Single Responsibility Principle)',
    'Appropriate abstractions and interface definitions (ParkingStrategy, PaymentMethod)',
    'Concurrency handling and state management for spots'
  )
),
(
  'prob-002',
  'elevator-control-system',
  'Design an Elevator Dispatching System',
  'Design an object-oriented elevator system for an N-floor commercial building managing multiple elevators with intelligent request dispatching and status monitoring.',
  'HARD',
  'STATE_MANAGEMENT',
  JSON_ARRAY(
    'Support multiple elevators operating simultaneously across N floors.',
    'Handle internal requests (passenger selects floor inside elevator car) and external requests (hall call buttons UP/DOWN).',
    'Dispatch the most optimal elevator based on proximity, current direction, and idle status.',
    'Support elevator states: IDLE, MOVING_UP, MOVING_DOWN, EMERGENCY_STOP, MAINTENANCE.',
    'Provide door operations: OPEN, CLOSING, CLOSED with obstruction safety.'
  ),
  JSON_ARRAY(
    'Dispatch strategy must be decoupled so algorithms (e.g. SCAN, LOOK, FCFS) can be swapped easily.',
    'Proper encapsulation of elevator car state.'
  ),
  JSON_ARRAY(
    'State Pattern implementation for elevator motion and door states',
    'Strategy Pattern for elevator request scheduling and dispatching',
    'Separation between individual elevator controllers and central dispatch dispatcher'
  )
),
(
  'prob-003',
  'vending-machine',
  'Design an Automated Vending Machine',
  'Design a classic automated vending machine supporting inventory management, multiple payment types, change calculation, and state-driven transaction flows.',
  'EASY',
  'OBJECT_ORIENTED_DESIGN',
  JSON_ARRAY(
    'Allow user to insert currency (coins/notes) and display current balance.',
    'Allow user to select an available product item from rack slots.',
    'Dispense item if inserted balance is sufficient and item is in stock.',
    'Return change accurately after item dispensing.',
    'Allow cancellation of transaction and refund of inserted money prior to dispensing.',
    'Allow inventory restocking and revenue collection by maintenance staff.'
  ),
  JSON_ARRAY(
    'Finite State Machine design (NoSelectionState, HasMoneyState, DispensingState, SoldOutState).',
    'Thread-safe inventory deduction and transaction rollback on failure.'
  ),
  JSON_ARRAY(
    'State Pattern usage without leaking state transitions into the main machine context',
    'Change return algorithm abstraction and coin dispenser balance tracking',
    'Clean separation of inventory management and transaction lifecycle'
  )
)
ON DUPLICATE KEY UPDATE title=VALUES(title);
