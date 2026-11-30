import {
  AttendanceRecord,
  BranchProfile,
  ChefReview,
  CustomerProfile,
  DailySalesPoint,
  DeliveryRider,
  ExpenseRecord,
  Reservation,
  RestaurantFeedback,
  SalaryTransaction,
  ShiftClosingReport,
  SupplierAccount,
  SupplierTransaction,
  TicTacToeGame,
  WaiterReview,
  WaiterServiceLog,
} from '../../../src/types/restaurant';
import { InternalStaffMember } from '../types';

export function createInitialReservations(now: number, min: number, hr: number): Reservation[] {
  return [
    {
      id: 'res-1',
      guestName: 'Fatima Javed',
      phone: '+92 300 4112901',
      partySize: 4,
      timeSlot: '20:00',
      tableId: 'T4',
      status: 'confirmed',
      notes: 'Window table preferred',
      createdAt: now - 3 * hr,
    },
    {
      id: 'res-2',
      guestName: 'Zainab & Saad',
      phone: '+92 321 7742019',
      partySize: 2,
      timeSlot: '20:15',
      tableId: 'T6',
      status: 'confirmed',
      notes: 'Anniversary dessert',
      createdAt: now - 2 * hr,
    },
    {
      id: 'res-3',
      guestName: 'Umer & Friends',
      phone: '+92 333 6610455',
      partySize: 5,
      timeSlot: 'Walk-in',
      tableId: null,
      status: 'waitlist',
      notes: 'Waiting 10 mins for VIP or Patio',
      createdAt: now - 10 * min,
    },
  ];
}

export function createInitialGames(now: number): Record<string, TicTacToeGame> {
  return {
    'T7-T3': {
      id: 'T7-T3',
      roomLabel: 'Table 07 vs Table 03',
      tableA: 'T7',
      tableB: 'T3',
      board: ['X', null, 'O', null, 'X', null, null, null, null],
      turn: 'O',
      winner: null,
      mode: 'pvp_tables',
      updatedAt: now - 40 * 1000,
    },
  };
}

export function createInitialHistoricalSales(): DailySalesPoint[] {
  return [
    { dateLabel: '6d ago', revenue: 34200, orders: 29, tips: 2840 },
    { dateLabel: '5d ago', revenue: 38900, orders: 33, tips: 3120 },
    { dateLabel: '4d ago', revenue: 31450, orders: 26, tips: 2490 },
    { dateLabel: '3d ago', revenue: 44800, orders: 38, tips: 3850 },
    { dateLabel: '2d ago', revenue: 51200, orders: 44, tips: 4410 },
    { dateLabel: 'Yesterday', revenue: 56400, orders: 49, tips: 4920 },
  ];
}

export function createInitialWaiterLogsAndReviews(
  now: number,
  hr: number
): {
  waiterServiceLogs: WaiterServiceLog[];
  waiterReviews: WaiterReview[];
  chefReviews: ChefReview[];
  restaurantFeedbacks: RestaurantFeedback[];
} {
  const day = 24 * hr;
  const waiterServiceLogs: WaiterServiceLog[] = [
    {
      id: 'wlog-1',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T1',
      tableLabel: 'Table 01',
      reason: 'Need water / cutlery',
      requestedAt: now - 3 * hr - 14 * 1000,
      arrivedAt: now - 3 * hr,
      responseSec: 14,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-2',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T5',
      tableLabel: 'Table 05',
      reason: 'Extra napkins',
      requestedAt: now - 1.5 * hr - 18 * 1000,
      arrivedAt: now - 1.5 * hr,
      responseSec: 18,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-3',
      waiterId: 'st-waiter-2',
      waiterName: 'Kamran Raza',
      tableId: 'T3',
      tableLabel: 'Table 03',
      reason: 'Menu question',
      requestedAt: now - 2 * hr - 25 * 1000,
      arrivedAt: now - 2 * hr,
      responseSec: 25,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-4',
      waiterId: 'st-waiter-2',
      waiterName: 'Kamran Raza',
      tableId: 'T4',
      tableLabel: 'Table 04',
      reason: 'Bill assistance',
      requestedAt: now - 5 * hr - 72 * 1000,
      arrivedAt: now - 5 * hr,
      responseSec: 72,
      guestConfirmed: 'no',
    },
    {
      id: 'wlog-5',
      waiterId: 'st-waiter-3',
      waiterName: 'Nadia Farooq',
      tableId: 'T7',
      tableLabel: 'Table 07',
      reason: 'Need water / cutlery',
      requestedAt: now - 4 * hr - 15 * 1000,
      arrivedAt: now - 4 * hr,
      responseSec: 15,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-6',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T2',
      tableLabel: 'Table 02',
      reason: 'Need water / cutlery',
      requestedAt: now - 2 * day - 12 * 1000,
      arrivedAt: now - 2 * day,
      responseSec: 12,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-7',
      waiterId: 'st-waiter-3',
      waiterName: 'Nadia Farooq',
      tableId: 'T12',
      tableLabel: 'Table 12',
      reason: 'Extra napkins',
      requestedAt: now - 3 * day - 19 * 1000,
      arrivedAt: now - 3 * day,
      responseSec: 19,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-8',
      waiterId: 'st-waiter-2',
      waiterName: 'Kamran Raza',
      tableId: 'T9',
      tableLabel: 'Table 09',
      reason: 'Menu question',
      requestedAt: now - 4 * day - 31 * 1000,
      arrivedAt: now - 4 * day,
      responseSec: 31,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-9',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T15',
      tableLabel: 'Table 15',
      reason: 'Bill assistance',
      requestedAt: now - 12 * day - 16 * 1000,
      arrivedAt: now - 12 * day,
      responseSec: 16,
      guestConfirmed: 'yes',
    },
    {
      id: 'wlog-10',
      waiterId: 'st-waiter-3',
      waiterName: 'Nadia Farooq',
      tableId: 'T18',
      tableLabel: 'Table 18',
      reason: 'Need water / cutlery',
      requestedAt: now - 18 * day - 17 * 1000,
      arrivedAt: now - 18 * day,
      responseSec: 17,
      guestConfirmed: 'yes',
    },
  ];

  const waiterReviews: WaiterReview[] = [
    {
      id: 'wrev-1',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T1',
      tableLabel: 'Table 01',
      rating: 5,
      comment: 'Bilal reached the table in seconds and served politely!',
      createdAt: now - 2.5 * hr,
    },
    {
      id: 'wrev-2',
      waiterId: 'st-waiter-3',
      waiterName: 'Nadia Farooq',
      tableId: 'T7',
      tableLabel: 'Table 07',
      rating: 5,
      comment: 'Very attentive for our family table.',
      createdAt: now - 3.8 * hr,
    },
    {
      id: 'wrev-3',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T5',
      tableLabel: 'Table 05',
      rating: 5,
      comment: 'Fast response and friendly Urdu hospitality.',
      createdAt: now - 1.2 * hr,
    },
    {
      id: 'wrev-4',
      waiterId: 'st-waiter-2',
      waiterName: 'Kamran Raza',
      tableId: 'T3',
      tableLabel: 'Table 03',
      rating: 4,
      comment: 'Good service with menu suggestions.',
      createdAt: now - 2 * day,
    },
    {
      id: 'wrev-5',
      waiterId: 'st-waiter-3',
      waiterName: 'Nadia Farooq',
      tableId: 'T12',
      tableLabel: 'Table 12',
      rating: 5,
      comment: 'Quick and courteous.',
      createdAt: now - 5 * day,
    },
    {
      id: 'wrev-6',
      waiterId: 'st-waiter',
      waiterName: 'Bilal Ahmed',
      tableId: 'T15',
      tableLabel: 'Table 15',
      rating: 5,
      comment: 'Best waiter service in Family Hall.',
      createdAt: now - 14 * day,
    },
    {
      id: 'wrev-7',
      waiterId: 'st-waiter-5',
      waiterName: 'Hassan Nawaz',
      tableId: 'T162',
      tableLabel: 'Table 162',
      rating: 5,
      comment: 'Outdoor lawn me service bohat tez aur professional thi!',
      createdAt: now - 2.2 * hr,
    },
    {
      id: 'wrev-8',
      waiterId: 'st-waiter-6',
      waiterName: 'Amina Tariq',
      tableId: 'T188',
      tableLabel: 'Table 188',
      rating: 5,
      comment: 'VIP Room ki hosting aur politeness shandar thi.',
      createdAt: now - 1.1 * hr,
    },
  ];

  const chefReviews: ChefReview[] = [
    {
      id: 'crev-1',
      chefId: 'st-chef',
      chefName: 'Usman Qureshi',
      dishId: 'menu-chicken-seekh',
      dishName: 'Chicken Seekh',
      tableId: 'T1',
      tableLabel: 'Table 01',
      rating: 5,
      comment: 'Charcoal smoky flavor aur masala bilkul lajawab tha!',
      suggestion: 'Mint chutney thori si extra serve karein.',
      createdAt: now - 3 * hr,
    },
    {
      id: 'crev-2',
      chefId: 'st-chef',
      chefName: 'Usman Qureshi',
      dishId: 'menu-paneer-tikka',
      dishName: 'Paneer Tikka',
      tableId: 'T5',
      tableLabel: 'Table 05',
      rating: 5,
      comment: 'Soft paneer aur fresh tandoori aroma!',
      createdAt: now - 1.5 * hr,
    },
    {
      id: 'crev-3',
      chefId: 'st-chef-2',
      chefName: 'Tariq Mehmood',
      dishId: 'menu-veg-biryani',
      dishName: 'Veg Biryani',
      tableId: 'T7',
      tableLabel: 'Table 07',
      rating: 5,
      comment: 'Saffron basmati aroma bohat acha tha!',
      suggestion: 'Biryani ke sath thora extra raita aur lemon slice add karein.',
      createdAt: now - 4 * hr,
    },
    {
      id: 'crev-4',
      chefId: 'st-chef-5',
      chefName: 'Mahira Siddiqui',
      dishId: 'menu-choco-lava',
      dishName: 'Choco Lava Cake',
      tableId: 'T3',
      tableLabel: 'Table 03',
      rating: 5,
      comment: 'Warm molten chocolate center was amazing!',
      suggestion: 'Vanilla scoop thora aur thanda rakhein to contrast aur acha lagta hai.',
      createdAt: now - 5 * hr,
    },
    {
      id: 'crev-5',
      chefId: 'st-chef-4',
      chefName: 'Zeeshan Haider',
      dishId: 'menu-french-fries',
      dishName: 'French Fries',
      tableId: 'T5',
      tableLabel: 'Table 05',
      rating: 5,
      comment: 'Bohat crispy aur garam fries thay, bilkul oil-free feel!',
      suggestion: 'Garlic mayo dip bhi options me add kar dein.',
      createdAt: now - 2.1 * hr,
    },
  ];

  const restaurantFeedbacks: RestaurantFeedback[] = [
    {
      id: 'rfb-1',
      tableId: 'T1',
      tableLabel: 'Table 01',
      rating: 5,
      comment: 'Clean family hall, fast service aur khana bohat tasty!',
      suggestion: 'Family hall mein halki instrumental music chalayein to aur maza aye.',
      createdAt: now - 3 * hr,
    },
    {
      id: 'rfb-2',
      tableId: 'T5',
      tableLabel: 'Table 05',
      rating: 5,
      comment: 'QR menu aur waiter arrival speed kamal hai!',
      suggestion: 'Weekend par Family Deal mein kulfi bhi shamil kar dein.',
      createdAt: now - 1.4 * hr,
    },
  ];

  return { waiterServiceLogs, waiterReviews, chefReviews, restaurantFeedbacks };
}

export function createInitialAttendanceAndSalary(
  staff: InternalStaffMember[],
  now: number,
  min: number,
  hr: number
): { attendanceRecords: AttendanceRecord[]; salaryTransactions: SalaryTransaction[] } {
  const day = 24 * hr;
  const toDateStr = (ts: number) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  };
  const attendanceRecords: AttendanceRecord[] = [];
  const todayStr = toDateStr(now);

  const activeTodayIds = new Set([
    'st-owner',
    'st-manager',
    'st-waiter',
    'st-waiter-5',
    'st-waiter-6',
    'st-waiter-7',
    'st-chef',
    'st-chef-2',
    'st-chef-3',
    'st-chef-4',
    'st-chef-5',
    'st-cashier',
  ]);
  for (const st of staff) {
    if (activeTodayIds.has(st.id)) {
      attendanceRecords.push({
        id: `att-${st.id}-today`,
        staffId: st.id,
        staffName: st.name,
        employeeCode: st.employeeCode || st.id.toUpperCase(),
        date: todayStr,
        status: 'present',
        checkInAt: now - 3 * hr,
        checkOutAt: null,
        workedMinutes: 180,
        scheduledIn: st.dutyInTime || '09:00',
        scheduledOut: st.dutyOutTime || '18:00',
        dutyNote: st.assignedDutyNote || '',
        method: 'qr_scan',
      });
    }
    const pastOffsets = [1, 2, 3, 4, 5, 7, 9, 11, 14, 18, 22, 26, 32, 38];
    pastOffsets.forEach((dOff, i) => {
      const ts = now - dOff * day;
      const isLeave =
        (st.id === 'st-waiter-2' && dOff === 3) ||
        (st.id === 'st-waiter-3' && dOff === 11) ||
        (st.id === 'st-waiter' && dOff === 22) ||
        (st.id === 'st-waiter-4' && dOff === 7);
      if (isLeave) {
        attendanceRecords.push({
          id: `att-${st.id}-d${dOff}`,
          staffId: st.id,
          staffName: st.name,
          employeeCode: st.employeeCode || st.id.toUpperCase(),
          date: toDateStr(ts),
          status: 'leave',
          checkInAt: null,
          checkOutAt: null,
          workedMinutes: 0,
          scheduledIn: st.dutyInTime || '09:00',
          scheduledOut: st.dutyOutTime || '18:00',
          leaveReason: i % 2 === 0 ? 'Weekly / Family Leave' : 'Casual Leave',
          method: 'manual',
        });
      } else {
        const mins = 480 + ((i * 25 + st.name.length * 7) % 75);
        attendanceRecords.push({
          id: `att-${st.id}-d${dOff}`,
          staffId: st.id,
          staffName: st.name,
          employeeCode: st.employeeCode || st.id.toUpperCase(),
          date: toDateStr(ts),
          status: i % 5 === 4 ? 'late' : 'present',
          checkInAt: ts - 9 * hr,
          checkOutAt: ts - 9 * hr + mins * min,
          workedMinutes: mins,
          scheduledIn: st.dutyInTime || '09:00',
          scheduledOut: st.dutyOutTime || '18:00',
          dutyNote: st.assignedDutyNote || '',
          method: i % 3 === 0 ? 'manual' : 'qr_scan',
        });
      }
    });
  }

  const salaryTransactions: SalaryTransaction[] = [
    {
      id: 'sal-tx-1',
      staffId: 'st-waiter',
      staffName: 'Bilal Ahmed',
      type: 'advance',
      amount: 4000,
      note: 'Mid-month family medical advance',
      actorName: 'Hamza Tariq',
      createdAt: now - 4 * 24 * hr,
    },
    {
      id: 'sal-tx-2',
      staffId: 'st-waiter-2',
      staffName: 'Kamran Raza',
      type: 'advance',
      amount: 6000,
      note: 'Cash advance against salary',
      actorName: 'Ayesha Siddiqui',
      createdAt: now - 5 * 24 * hr,
    },
    {
      id: 'sal-tx-3',
      staffId: 'st-waiter-2',
      staffName: 'Kamran Raza',
      type: 'deduction',
      amount: 500,
      note: 'Uniform & crockery breakage deduction',
      actorName: 'Ayesha Siddiqui',
      createdAt: now - 2 * 24 * hr,
    },
    {
      id: 'sal-tx-4',
      staffId: 'st-chef',
      staffName: 'Usman Qureshi',
      type: 'advance',
      amount: 8000,
      note: 'Home utility advance',
      actorName: 'Hamza Tariq',
      createdAt: now - 6 * 24 * hr,
    },
    {
      id: 'sal-tx-5',
      staffId: 'st-waiter',
      staffName: 'Bilal Ahmed',
      type: 'reward',
      amount: 500,
      note: 'Top Guest Review Star Bonus',
      actorName: 'Hamza Tariq',
      createdAt: now - 1 * 24 * hr,
    },
  ];

  return { attendanceRecords, salaryTransactions };
}

export function createInitialProEntities(now: number, hr: number): {
  branches: BranchProfile[];
  riders: DeliveryRider[];
  customers: CustomerProfile[];
  expenses: ExpenseRecord[];
  suppliers: SupplierAccount[];
  supplierTransactions: SupplierTransaction[];
  shiftClosings: ShiftClosingReport[];
} {
  const day = 24 * hr;
  const branches: BranchProfile[] = [
    {
      id: 'br-main',
      name: 'Gulberg Main Branch',
      city: 'Lahore',
      address: 'MM Alam Road, Gulberg III, Lahore',
      phone: '+92 42 35751122',
      active: true,
    },
    {
      id: 'br-dha',
      name: 'DHA Phase 5 Branch',
      city: 'Lahore',
      address: 'Commercial Sector C, DHA Phase 5, Lahore',
      phone: '+92 42 37184455',
      active: true,
    },
    {
      id: 'br-jt',
      name: 'Johar Town Branch',
      city: 'Lahore',
      address: 'G1 Market Main Boulevard, Johar Town, Lahore',
      phone: '+92 42 35319900',
      active: true,
    },
  ];

  const riders: DeliveryRider[] = [
    {
      id: 'rid-1',
      name: 'Faisal Rider',
      phone: '+92 300 4411882',
      vehicleNumber: 'LEB-4412',
      status: 'on_delivery',
      deliveriesCompleted: 18,
    },
    {
      id: 'rid-2',
      name: 'Bilal Bike',
      phone: '+92 322 7788991',
      vehicleNumber: 'LER-9021',
      status: 'available',
      deliveriesCompleted: 14,
    },
    {
      id: 'rid-3',
      name: 'Asif Express',
      phone: '+92 331 5544223',
      vehicleNumber: 'LEA-7734',
      status: 'available',
      deliveriesCompleted: 11,
    },
  ];

  const customers: CustomerProfile[] = [
    {
      id: 'cust-1',
      name: 'Ahmed Raza',
      phone: '0300-4411223',
      address: 'House 42, Block H, Gulberg II, Lahore',
      visitCount: 6,
      totalSpent: 14200,
      loyaltyPoints: 340,
      lastVisitAt: now - 2 * hr,
      notes: 'Extra mint chutney with seekh kebab',
      createdAt: now - 30 * day,
    },
    {
      id: 'cust-2',
      name: 'Zainab Khan',
      phone: '0321-8899441',
      address: 'Flat 12, Askari 11, Lahore',
      visitCount: 4,
      totalSpent: 9850,
      loyaltyPoints: 220,
      lastVisitAt: now - 4 * hr,
      notes: 'Prefers family lounge & JazzCash',
      createdAt: now - 25 * day,
    },
    {
      id: 'cust-3',
      name: 'Saad Malik',
      phone: '0333-5511990',
      address: 'Street 14, DHA Phase 5, Lahore',
      visitCount: 8,
      totalSpent: 21400,
      loyaltyPoints: 510,
      lastVisitAt: now - 1 * day,
      notes: 'Regular weekend biryani family deal order',
      createdAt: now - 40 * day,
    },
    {
      id: 'cust-4',
      name: 'Hina Tariq',
      phone: '0345-7722334',
      address: 'Block G3, Johar Town, Lahore',
      visitCount: 3,
      totalSpent: 5400,
      loyaltyPoints: 115,
      lastVisitAt: now - 3 * day,
      createdAt: now - 15 * day,
    },
    {
      id: 'cust-5',
      name: 'Omer Farooq',
      phone: '0312-9900112',
      address: 'Model Town Link Road, Lahore',
      visitCount: 5,
      totalSpent: 11800,
      loyaltyPoints: 280,
      lastVisitAt: now - 6 * hr,
      createdAt: now - 20 * day,
    },
  ];

  const expenses: ExpenseRecord[] = [
    {
      id: 'exp-1',
      title: 'Commercial Gas Cylinder Refill',
      category: 'Utilities (Bijli / Gas)',
      amount: 3200,
      source: 'Cash Drawer',
      note: 'Tandoor & main range evening backup cylinder',
      actorName: 'Ayesha Siddiqui',
      branchId: 'br-main',
      branchName: 'Gulberg Main Branch',
      createdAt: now - 4 * hr,
    },
    {
      id: 'exp-2',
      title: 'Sabzi Mandi Morning Cash Purchase',
      category: 'Kitchen Supplies',
      amount: 1850,
      source: 'Cash Drawer',
      note: 'Fresh coriander, green chilies, tomatoes, onions',
      actorName: 'Usman Qureshi',
      branchId: 'br-main',
      branchName: 'Gulberg Main Branch',
      createdAt: now - 7 * hr,
    },
    {
      id: 'exp-3',
      title: 'Staff Lunch & Evening Chai',
      category: 'Staff Meal / Tea',
      amount: 650,
      source: 'Cash Drawer',
      note: 'Milk, tea leaves, sugar for kitchen & waiters',
      actorName: 'Bilal Ahmed',
      branchId: 'br-main',
      branchName: 'Gulberg Main Branch',
      createdAt: now - 2 * hr,
    },
    {
      id: 'exp-4',
      title: 'Electricity & Generator Diesel',
      category: 'Utilities (Bijli / Gas)',
      amount: 14500,
      source: 'Bank / JazzCash',
      note: 'Backup generator fuel & weekly utility top-up',
      actorName: 'Hamza Tariq',
      branchId: 'br-main',
      branchName: 'Gulberg Main Branch',
      createdAt: now - 1 * day,
    },
  ];

  const suppliers: SupplierAccount[] = [
    {
      id: 'sup-1',
      name: 'Royal Grain Co.',
      phone: '+92 300 8421100',
      category: 'Grains & Rice',
      openingBalance: 12000,
      totalCredit: 28000,
      totalPaid: 22000,
      balance: 18000,
      notes: 'Super Basmati Sella & Atta monthly credit account',
      createdAt: now - 30 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'sup-2',
      name: 'Dalda & Sufi Distributors',
      phone: '+92 321 4455901',
      category: 'Cooking Oil & Ghee',
      openingBalance: 5000,
      totalCredit: 21600,
      totalPaid: 15000,
      balance: 11600,
      notes: 'Ghee & 16L cooking oil tins',
      createdAt: now - 25 * day,
      updatedAt: now - 18 * hr,
    },
    {
      id: 'sup-3',
      name: 'FarmFresh Meats',
      phone: '+92 333 7711220',
      category: 'Proteins',
      openingBalance: 0,
      totalCredit: 34500,
      totalPaid: 26000,
      balance: 8500,
      notes: 'Daily morning boneless chicken & mutton supply',
      createdAt: now - 20 * day,
      updatedAt: now - 8 * hr,
    },
    {
      id: 'sup-4',
      name: 'Haleeb Dairy Direct',
      phone: '+92 345 9911004',
      category: 'Dairy',
      openingBalance: 2500,
      totalCredit: 14000,
      totalPaid: 12500,
      balance: 4000,
      notes: 'Fresh paneer, cream, yogurt & butter',
      createdAt: now - 18 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const supplierTransactions: SupplierTransaction[] = [
    {
      id: 'stx-1',
      supplierId: 'sup-3',
      supplierName: 'FarmFresh Meats',
      type: 'credit_purchase',
      amount: 14500,
      invoiceRef: 'INV-FF-882',
      note: '50 kg chicken boneless morning delivery',
      actorName: 'Ayesha Siddiqui',
      createdAt: now - 8 * hr,
    },
    {
      id: 'stx-2',
      supplierId: 'sup-3',
      supplierName: 'FarmFresh Meats',
      type: 'payment',
      amount: 10000,
      method: 'Bank Transfer',
      invoiceRef: 'PAY-401',
      note: 'Partial settlement via Meezan Bank',
      actorName: 'Hamza Tariq',
      createdAt: now - 6 * hr,
    },
    {
      id: 'stx-3',
      supplierId: 'sup-2',
      supplierName: 'Dalda & Sufi Distributors',
      type: 'credit_purchase',
      amount: 10800,
      invoiceRef: 'INV-DS-319',
      note: '20L Desi Ghee & Cooking Oil tins',
      actorName: 'Hamza Tariq',
      createdAt: now - 18 * hr,
    },
    {
      id: 'stx-4',
      supplierId: 'sup-1',
      supplierName: 'Royal Grain Co.',
      type: 'payment',
      amount: 12000,
      method: 'Cash',
      invoiceRef: 'PAY-398',
      note: 'Weekly basmati rice khata payment',
      actorName: 'Hamza Tariq',
      createdAt: now - 1 * day,
    },
  ];

  const shiftClosings: ShiftClosingReport[] = [
    {
      id: 'shf-prev-1',
      branchId: 'br-main',
      branchName: 'Gulberg Main Branch',
      openedByStaffName: 'Ayesha Siddiqui',
      closedByStaffName: 'Hamza Tariq',
      openedAt: now - 30 * hr,
      closedAt: now - 16 * hr,
      openingCash: 10000,
      cashSales: 22400,
      cardSales: 14800,
      jazzCashSales: 11200,
      bankSales: 8000,
      totalSales: 56400,
      cashExpensesPaid: 4300,
      expectedCashInDrawer: 28100,
      actualCountedCash: 28050,
      variance: -50,
      orderCount: 49,
      notes: 'Yesterday night closing balanced within Rs. 50.',
    },
  ];

  return { branches, riders, customers, expenses, suppliers, supplierTransactions, shiftClosings };
}
