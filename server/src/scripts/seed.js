import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User, Group, Expense, Settlement, Activity } from '../models/index.js';

/**
 * Splits an integer paise amount equally among `userIds`,
 * distributing any remainder paise (1 paise each) to the first members.
 */
function buildEqualSplits(amountPaise, userIds) {
  const count = userIds.length;
  const base = Math.floor(amountPaise / count);
  const remainder = amountPaise % count;
  return userIds.map((user, idx) => ({
    user,
    amount: base + (idx < remainder ? 1 : 0),
  }));
}

/**
 * Splits an integer paise amount by integer percentages summing to 100,
 * adjusting the last member by any rounding delta so total matches `amountPaise`.
 */
function buildPercentageSplits(amountPaise, entries) {
  let allocated = 0;
  return entries.map((entry, idx) => {
    const isLast = idx === entries.length - 1;
    const share = isLast
      ? amountPaise - allocated
      : Math.round((amountPaise * entry.percentage) / 100);
    allocated += share;
    return {
      user: entry.user,
      amount: share,
      percentage: entry.percentage,
    };
  });
}

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function seed() {
  await connectDB(env.mongodbUri);

  console.info('Clearing existing data...');
  await Promise.all([
    Activity.deleteMany({}),
    Settlement.deleteMany({}),
    Expense.deleteMany({}),
    Group.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.info('Creating demo users...');
  const users = await User.create([
    { name: 'Aarav Sharma', email: 'aarav@khatamate.in', passwordHash: 'Password123!' },
    { name: 'Priya Nair', email: 'priya@khatamate.in', passwordHash: 'Password123!' },
    { name: 'Rohan Verma', email: 'rohan@khatamate.in', passwordHash: 'Password123!' },
    { name: 'Meera Kulkarni', email: 'meera@khatamate.in', passwordHash: 'Password123!' },
  ]);

  const [aarav, priya, rohan, meera] = users;
  const memberIds = users.map((u) => u._id);

  console.info('Creating demo group...');
  const group = await Group.create({
    name: 'Indiranagar Flat 402',
    description: 'Monthly flat expenses, chai runs, and weekend errands.',
    inviteCode: 'FLAT42',
    members: memberIds,
    createdBy: aarav._id,
  });

  await Activity.create({
    group: group._id,
    actor: aarav._id,
    action: 'GROUP_CREATED',
    entityType: 'Group',
    entityId: group._id,
    summary: 'Aarav Sharma created "Indiranagar Flat 402"',
    createdAt: daysAgo(28),
  });

  const rawExpenses = [
    {
      title: 'Monthly Flat Rent (December)',
      amount: 3200000, // Rs 32,000
      paidBy: aarav._id,
      category: 'Rent',
      date: daysAgo(26),
      note: 'Transferred to landlord via NEFT',
      splitType: 'percentage',
      splits: buildPercentageSplits(3200000, [
        { user: aarav._id, percentage: 28 }, // Master bedroom
        { user: priya._id, percentage: 24 },
        { user: rohan._id, percentage: 24 },
        { user: meera._id, percentage: 24 },
      ]),
    },
    {
      title: 'ACT Fibernet 300 Mbps',
      amount: 117900, // Rs 1,179
      paidBy: priya._id,
      category: 'Wifi',
      date: daysAgo(25),
      note: 'Includes GST',
      splitType: 'equal',
      splits: buildEqualSplits(117900, memberIds),
    },
    {
      title: 'BESCOM Electricity Bill',
      amount: 246000, // Rs 2,460
      paidBy: rohan._id,
      category: 'Utilities',
      date: daysAgo(23),
      note: 'Geyser + AC usage',
      splitType: 'equal',
      splits: buildEqualSplits(246000, memberIds),
    },
    {
      title: 'BigBasket Weekly Groceries',
      amount: 184500, // Rs 1,845
      paidBy: meera._id,
      category: 'Groceries',
      date: daysAgo(22),
      note: 'Rice, dal, curd, coffee powder, veggies',
      splitType: 'equal',
      splits: buildEqualSplits(184500, memberIds),
    },
    {
      title: 'Evening Filter Coffee & Samosas',
      amount: 22000, // Rs 220
      paidBy: aarav._id,
      category: 'Chai & Snacks',
      date: daysAgo(21),
      note: 'From Third Wave & corner stall',
      splitType: 'equal',
      splits: buildEqualSplits(22000, memberIds),
    },
    {
      title: 'Cook Didi Monthly Salary',
      amount: 600000, // Rs 6,000
      paidBy: priya._id,
      category: 'Utilities',
      date: daysAgo(19),
      note: 'Morning + evening tiffin',
      splitType: 'equal',
      splits: buildEqualSplits(600000, memberIds),
    },
    {
      title: 'Indane LPG Cylinder Refill',
      amount: 91500, // Rs 915
      paidBy: rohan._id,
      category: 'Utilities',
      date: daysAgo(18),
      note: '',
      splitType: 'equal',
      splits: buildEqualSplits(91500, memberIds),
    },
    {
      title: 'Fresh Milk & Bread (Week 2)',
      amount: 48000, // Rs 480
      paidBy: meera._id,
      category: 'Groceries',
      date: daysAgo(16),
      note: 'Nandini packets + brown bread',
      splitType: 'exact',
      splits: [
        { user: aarav._id, amount: 12000 },
        { user: priya._id, amount: 12000 },
        { user: rohan._id, amount: 12000 },
        { user: meera._id, amount: 12000 },
      ],
    },
    {
      title: 'Friday Night Biryani Order',
      amount: 142000, // Rs 1,420
      paidBy: aarav._id,
      category: 'Dining Out',
      date: daysAgo(15),
      note: 'Meghana Foods — 2 boneless + 1 veg',
      splitType: 'exact',
      splits: [
        { user: aarav._id, amount: 40000 },
        { user: priya._id, amount: 32000 },
        { user: rohan._id, amount: 40000 },
        { user: meera._id, amount: 30000 },
      ],
    },
    {
      title: 'Nandi Hills Sunrise Ride Fuel',
      amount: 120000, // Rs 1,200
      paidBy: rohan._id,
      category: 'Travel',
      date: daysAgo(13),
      note: 'Petrol split for two bikes',
      splitType: 'equal',
      splits: buildEqualSplits(120000, memberIds),
    },
    {
      title: 'Chai Point Ginger Tea & Bun Maska',
      amount: 34000, // Rs 340
      paidBy: priya._id,
      category: 'Chai & Snacks',
      date: daysAgo(12),
      note: 'Rainy evening cravings',
      splitType: 'equal',
      splits: buildEqualSplits(34000, memberIds),
    },
    {
      title: 'Drinking Water Cans (10x)',
      amount: 40000, // Rs 400
      paidBy: meera._id,
      category: 'Utilities',
      date: daysAgo(11),
      note: 'Bisleri 20L cans',
      splitType: 'equal',
      splits: buildEqualSplits(40000, memberIds),
    },
    {
      title: 'Zepto Late Night Snacks',
      amount: 56500, // Rs 565
      paidBy: rohan._id,
      category: 'Chai & Snacks',
      date: daysAgo(9),
      note: 'Makhana, chips, cold brew',
      splitType: 'exact',
      splits: [
        { user: aarav._id, amount: 15000 },
        { user: priya._id, amount: 11500 },
        { user: rohan._id, amount: 15000 },
        { user: meera._id, amount: 15000 },
      ],
    },
    {
      title: 'D-Mart Household Supplies',
      amount: 215000, // Rs 2,150
      paidBy: priya._id,
      category: 'Groceries',
      date: daysAgo(8),
      note: 'Detergent, dishwash, tissues, mop',
      splitType: 'equal',
      splits: buildEqualSplits(215000, memberIds),
    },
    {
      title: 'Uber to Airport (Priya + Meera)',
      amount: 118000, // Rs 1,180
      paidBy: priya._id,
      category: 'Travel',
      date: daysAgo(7),
      note: 'Shared cab for 6am flight',
      splitType: 'equal',
      splits: buildEqualSplits(118000, [priya._id, meera._id]),
    },
    {
      title: 'Sunday Masala Dosa Breakfast',
      amount: 64000, // Rs 640
      paidBy: aarav._id,
      category: 'Dining Out',
      date: daysAgo(5),
      note: 'Rameshwaram Cafe',
      splitType: 'equal',
      splits: buildEqualSplits(64000, memberIds),
    },
    {
      title: 'Fresh Fruits & Vegetables',
      amount: 79000, // Rs 790
      paidBy: meera._id,
      category: 'Groceries',
      date: daysAgo(4),
      note: 'Local mandi',
      splitType: 'equal',
      splits: buildEqualSplits(79000, memberIds),
    },
    {
      title: 'Maid & Cleaning Service',
      amount: 250000, // Rs 2,500
      paidBy: aarav._id,
      category: 'Utilities',
      date: daysAgo(3),
      note: 'Monthly sweeping and mopping',
      splitType: 'equal',
      splits: buildEqualSplits(250000, memberIds),
    },
    {
      title: 'Cutting Chai & Bhajji',
      amount: 16000, // Rs 160
      paidBy: rohan._id,
      category: 'Chai & Snacks',
      date: daysAgo(2),
      note: 'After evening walk',
      splitType: 'equal',
      splits: buildEqualSplits(16000, memberIds),
    },
    {
      title: 'Spare Extension Board & Bulbs',
      amount: 85000, // Rs 850
      paidBy: meera._id,
      category: 'Other',
      date: daysAgo(1),
      note: 'Hallway LED + Belkin strip',
      splitType: 'equal',
      splits: buildEqualSplits(85000, memberIds),
    },
  ];

  console.info(`Creating ${rawExpenses.length} expenses...`);
  const userMap = new Map(users.map((u) => [String(u._id), u.name]));

  for (const expData of rawExpenses) {
    const expense = await Expense.create({
      group: group._id,
      createdBy: expData.paidBy,
      ...expData,
    });
    const payerName = userMap.get(String(expData.paidBy));
    await Activity.create({
      group: group._id,
      actor: expData.paidBy,
      action: 'EXPENSE_ADDED',
      entityType: 'Expense',
      entityId: expense._id,
      summary: `${payerName} added "${expense.title}" (₹${(expense.amount / 100).toFixed(2)})`,
      metadata: { amount: expense.amount, category: expense.category },
      createdAt: expData.date,
    });
  }

  console.info('Creating 2 settlements...');
  const settlementsData = [
    {
      group: group._id,
      from: rohan._id,
      to: aarav._id,
      amount: 500000, // Rs 5,000
      date: daysAgo(10),
      note: 'UPI partial rent settle',
      createdBy: rohan._id,
    },
    {
      group: group._id,
      from: meera._id,
      to: aarav._id,
      amount: 450000, // Rs 4,500
      date: daysAgo(6),
      note: 'GPay for rent share',
      createdBy: meera._id,
    },
  ];

  for (const sData of settlementsData) {
    const settlement = await Settlement.create(sData);
    const fromName = userMap.get(String(sData.from));
    const toName = userMap.get(String(sData.to));
    await Activity.create({
      group: group._id,
      actor: sData.createdBy,
      action: 'SETTLEMENT_RECORDED',
      entityType: 'Settlement',
      entityId: settlement._id,
      summary: `${fromName} paid ${toName} ₹${(sData.amount / 100).toFixed(2)}`,
      metadata: { amount: sData.amount },
      createdAt: sData.date,
    });
  }

  console.info('Seed complete!');
  console.info('Demo Group: Indiranagar Flat 402 (Invite Code: FLAT42)');
  console.info('Demo Users (password: Password123!):');
  for (const u of users) {
    console.info(`  - ${u.name} <${u.email}>`);
  }

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
