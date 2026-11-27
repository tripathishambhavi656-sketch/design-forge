const Problem = require('../domain/Problem');

const seedProblemData = [
  {
    id: 'prob-001',
    slug: 'parking-lot-system',
    title: 'Design a Multi-Floor Parking Lot System',
    description: 'Design an automated multi-level parking lot system supporting different vehicle types, automated spot assignment, dynamic hourly fee calculation, and concurrent entry/exit gates.',
    difficulty: 'MEDIUM',
    category: 'OBJECT_ORIENTED_DESIGN',
    requirements: [
      'Support multiple vehicle types: Motorcycle, Compact Car, Large SUV/Van, Electric Car, and Heavy Truck.',
      'Support specialized parking spot types matching vehicle categories: Motorcycle, Compact, Regular, Large, and EV Charging Spot.',
      'Automatically allocate the nearest available spot upon vehicle entry according to vehicle dimensions.',
      'Issue an entry ticket containing ticket ID, vehicle registration plate, assigned spot ID, and entry timestamp.',
      'Process payment at exit gates calculating hourly parking fees based on spot type and duration parked.',
      'Provide real-time capacity monitoring and display boards indicating available spots per floor and per type.'
    ],
    constraints: [
      'Concurrency: Multiple vehicles entering and exiting concurrently must not be allocated the same parking spot.',
      'Extensibility: Adding new vehicle types or pricing schemes must adhere to Open/Closed Principle without modifying core spot search logic.',
      'Scale: Must cleanly handle multi-floor layouts (e.g. 5 floors with 100 spots each).'
    ],
    evaluationRubrics: [
      {
        criterion: 'REQUIREMENT_COVERAGE',
        description: 'Covers vehicle types, spot types, ticket lifecycle, and exit billing accurately.'
      },
      {
        criterion: 'CLASS_RESPONSIBILITIES',
        description: 'Clear Single Responsibility Principle (SRP) across ParkingLot, Floor, Spot, Ticket, and PaymentService.'
      },
      {
        criterion: 'COUPLING_AND_COHESION',
        description: 'Decoupled parking strategy (e.g. Strategy pattern for nearest spot allocation vs random).'
      },
      {
        criterion: 'EXTENSIBILITY_AND_PATTERNS',
        description: 'Sensible abstraction of Vehicle hierarchy and PricingStrategy.'
      }
    ]
  },
  {
    id: 'prob-002',
    slug: 'elevator-control-system',
    title: 'Design an Elevator Dispatching System',
    description: 'Design an object-oriented elevator system for an N-floor commercial building managing multiple elevator cars with intelligent request dispatching and status monitoring.',
    difficulty: 'HARD',
    category: 'STATE_MANAGEMENT',
    requirements: [
      'Manage multiple elevator cars operating simultaneously across N floors.',
      'Handle internal requests (passenger inside car selects a destination floor) and external requests (hall call buttons UP and DOWN).',
      'Intelligently dispatch the most optimal elevator car based on car proximity, current travel direction, and load capacity.',
      'Model elevator motion states: IDLE, MOVING_UP, MOVING_DOWN, EMERGENCY_STOP, and MAINTENANCE.',
      'Model door safety mechanisms: OPEN, CLOSING, CLOSED with obstruction safety sensors.'
    ],
    constraints: [
      'Dispatch Algorithm Extensibility: Scheduling algorithm (e.g. SCAN/LOOK/FCFS) must be decoupled from the physical elevator controller.',
      'State Consistency: Elevator must not change direction abruptly without servicing intermediate stops in the current travel direction.',
      'Safety: Emergency stop signals must immediately halt motion and prioritize passenger evacuation.'
    ],
    evaluationRubrics: [
      {
        criterion: 'CLASS_RESPONSIBILITIES',
        description: 'Clear separation between ElevatorController, Dispatcher, Floor, Door, and Request entities.'
      },
      {
        criterion: 'STATE_MANAGEMENT',
        description: 'Proper use of State pattern to encapsulate motion and door states without messy nested conditionals.'
      },
      {
        criterion: 'COUPLING_AND_COHESION',
        description: 'Pluggable scheduling strategy via clear interface abstractions.'
      }
    ]
  },
  {
    id: 'prob-003',
    slug: 'vending-machine',
    title: 'Design an Automated Vending Machine',
    description: 'Design a classic automated vending machine supporting inventory management, multiple payment types, change calculation, and state-driven transaction flows.',
    difficulty: 'EASY',
    category: 'OBJECT_ORIENTED_DESIGN',
    requirements: [
      'Accept currency insertions (coins and notes) and maintain real-time current balance display.',
      'Allow customers to browse and select products from keypad rack coordinates.',
      'Validate sufficient balance and stock availability before dispensing the selected item.',
      'Calculate and dispense exact change after successful product delivery.',
      'Allow customer to cancel transaction at any point before dispensing and receive a 100% refund of inserted currency.',
      'Support administrative operations for restocking product inventory and collecting cash reserves.'
    ],
    constraints: [
      'State Pattern: State transitions (NoMoney, HasMoney, Dispensing, SoldOut) must be strictly encapsulated.',
      'Transactional Integrity: Item dispensing and balance deduction must occur atomically or rollback on mechanical failure.',
      'Change Dispensing: Return change using available coin denominations or warn user if exact change is unavailable.'
    ],
    evaluationRubrics: [
      {
        criterion: 'CLASS_RESPONSIBILITIES',
        description: 'Proper division of duties between VendingMachine context, InventoryManager, CashRegister, and State classes.'
      },
      {
        criterion: 'STATE_MANAGEMENT',
        description: 'Clean implementation of State design pattern avoiding god-class anti-patterns.'
      },
      {
        criterion: 'DESIGN_TRADE_OFFS',
        description: 'Realistic handling of coin inventory limitations and out-of-stock scenarios.'
      }
    ]
  }
];

// Convert to validated Problem domain entities
const seedProblems = seedProblemData.map((data) => new Problem(data));

module.exports = {
  seedProblems,
  seedProblemData
};
