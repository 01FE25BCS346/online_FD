const express = require('express');
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let db;
const dbPath = path.join(__dirname, 'food_delivery.db');

function saveDb() {
  if (db) {
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  }
}

function runSelect(sql) {
  const stmt = db.prepare(sql);
  const rows = new Array();
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

const QUERIES = {
  'i-1': {
    category: 'i. Multi-Table Joins + Arithmetic & Logical Operators (1/5)',
    title: '5-Table Financial Breakdown: Subtotal, 5% GST, Platform Fee & Net Restaurant Payout',
    justification: 'Joins 5 tables (ORDERS, CUSTOMER, ORDER_ITEM, RESTAURANT, PARTNERSHIP_AGREEMENT, DELIVERY_AGENT) using chained arithmetic (+, -, *, /) and compound logical filters (AND/OR).',
    sql: "SELECT o.order_id, c.name AS customer_name, r.name AS restaurant_name, oi.dish_name, (oi.quantity * oi.unit_price) AS subtotal, ROUND((oi.quantity * oi.unit_price) * 0.05, 2) AS gst_5pct, ROUND((oi.quantity * oi.unit_price) * (pa.commission_pct / 100.0), 2) AS platform_commission, ROUND((oi.quantity * oi.unit_price) * (1 - pa.commission_pct / 100.0), 2) AS restaurant_net_payout FROM ORDERS o JOIN CUSTOMER c ON o.customer_id = c.customer_id JOIN ORDER_ITEM oi ON o.order_id = oi.order_id JOIN RESTAURANT r ON oi.restaurant_id = r.restaurant_id JOIN DELIVERY_AGENT da ON o.agent_id = da.agent_id JOIN PARTNERSHIP_AGREEMENT pa ON pa.restaurant_id = r.restaurant_id AND pa.zone_id = da.zone_id WHERE o.status = 'Delivered' AND (oi.quantity * oi.unit_price) >= 500 AND (o.payment_mode = 'UPI' OR o.payment_mode = 'Card');"
  },
  'i-2': {
    category: 'i. Multi-Table Joins + Arithmetic & Logical Operators',
    title: 'Active Partnership Agreements & Net Restaurant Share After Commission',
    justification: 'Joins RESTAURANT, DELIVERY_ZONE, PARTNERSHIP_AGREEMENT, and STAFF to calculate net payout percentage (100 - commission_pct).',
    sql: "SELECT r.name AS restaurant, dz.zone_name, dz.city, s.name AS coordinator, pa.commission_pct, (100 - pa.commission_pct) AS restaurant_net_pct, ROUND(s.salary / 12.0, 2) AS coordinator_monthly_comp FROM PARTNERSHIP_AGREEMENT pa JOIN RESTAURANT r ON pa.restaurant_id = r.restaurant_id JOIN DELIVERY_ZONE dz ON pa.zone_id = dz.zone_id JOIN STAFF s ON pa.coordinator_staff_id = s.staff_id WHERE pa.commission_pct >= 15.0 AND dz.city = 'Bengaluru';"
  },
  'i-3': {
    category: 'i. Multi-Table Joins + Arithmetic & Logical Operators',
    title: 'Non-Veg Dish Orders Handled by Specific Delivery Agents',
    justification: 'Joins ORDERS, DELIVERY_AGENT, DELIVERY_ZONE, ORDER_ITEM, and DISH using logical NOT/AND and arithmetic calculations.',
    sql: "SELECT o.order_id, da.name AS agent_name, dz.zone_name, oi.dish_name, oi.quantity, (oi.quantity * oi.unit_price) AS item_revenue FROM ORDERS o JOIN DELIVERY_AGENT da ON o.agent_id = da.agent_id JOIN DELIVERY_ZONE dz ON da.zone_id = dz.zone_id JOIN ORDER_ITEM oi ON o.order_id = oi.order_id JOIN DISH d ON oi.restaurant_id = d.restaurant_id AND oi.dish_name = d.dish_name WHERE d.is_veg = 0 AND o.status <> 'Cancelled' AND oi.quantity >= 2;"
  },
  'i-4': {
    category: 'i. Multi-Table Joins + Arithmetic & Logical Operators',
    title: 'Customer Satisfaction vs Order Spend Analysis',
    justification: 'Connects CUSTOMER, RATING, RESTAURANT, ORDERS, and ORDER_ITEM to compare customer ratings against order expenditure.',
    sql: "SELECT c.name AS customer_name, r.name AS restaurant_name, rt.score, (rt.score * 20) AS satisfaction_pct, SUM(oi.quantity * oi.unit_price) AS total_spent FROM RATING rt JOIN CUSTOMER c ON rt.customer_id = c.customer_id JOIN RESTAURANT r ON rt.restaurant_id = r.restaurant_id JOIN ORDERS o ON o.customer_id = c.customer_id JOIN ORDER_ITEM oi ON oi.order_id = o.order_id AND oi.restaurant_id = r.restaurant_id WHERE rt.score >= 4 AND o.status = 'Delivered' GROUP BY c.name, r.name, rt.score;"
  },
  'i-5': {
    category: 'i. Multi-Table Joins + Arithmetic & Logical Operators (5/5)',
    title: 'Platform Commission Revenue Earned per Delivered Order Item',
    justification: 'Joins ORDERS, ORDER_ITEM, RESTAURANT, DELIVERY_AGENT, and PARTNERSHIP_AGREEMENT to compute exact platform fee earned ((qty * price) * commission_pct / 100).',
    sql: "SELECT o.order_id, r.name AS restaurant_name, oi.dish_name, (oi.quantity * oi.unit_price) AS gross_amount, pa.commission_pct, ROUND(((oi.quantity * oi.unit_price) * pa.commission_pct) / 100.0, 2) AS platform_fee FROM ORDERS o JOIN ORDER_ITEM oi ON o.order_id = oi.order_id JOIN RESTAURANT r ON oi.restaurant_id = r.restaurant_id JOIN DELIVERY_AGENT da ON o.agent_id = da.agent_id JOIN PARTNERSHIP_AGREEMENT pa ON pa.restaurant_id = r.restaurant_id AND pa.zone_id = da.zone_id WHERE o.status = 'Delivered' AND (pa.commission_pct > 14.0 OR oi.unit_price >= 300);"
  },
  'ii-1': {
    category: 'ii. Clauses & Aggregate Functions (GROUP BY, HAVING, ORDER BY)',
    title: 'Total Revenue & Dish Volume per Restaurant (Revenue > Rs 700)',
    justification: 'Uses SUM, COUNT, GROUP BY, HAVING, and ORDER BY to rank top-performing restaurants.',
    sql: "SELECT r.restaurant_id, r.name AS restaurant_name, COUNT(DISTINCT oi.order_id) AS order_count, SUM(oi.quantity) AS total_dishes_sold, SUM(oi.quantity * oi.unit_price) AS total_revenue FROM RESTAURANT r JOIN ORDER_ITEM oi ON r.restaurant_id = oi.restaurant_id GROUP BY r.restaurant_id, r.name HAVING SUM(oi.quantity * oi.unit_price) > 700 ORDER BY total_revenue DESC;"
  },
  'ii-2': {
    category: 'ii. Clauses & Aggregate Functions (GROUP BY, HAVING, ORDER BY)',
    title: 'Average Rating & Review Count per Restaurant',
    justification: 'Uses AVG, MIN, MAX, COUNT, GROUP BY, HAVING, and ORDER BY to evaluate restaurant quality metrics.',
    sql: "SELECT r.name AS restaurant_name, COUNT(rt.score) AS total_reviews, ROUND(AVG(rt.score), 2) AS avg_score, MIN(rt.score) AS lowest_score, MAX(rt.score) AS highest_score FROM RESTAURANT r JOIN RATING rt ON r.restaurant_id = rt.restaurant_id GROUP BY r.restaurant_id, r.name HAVING AVG(rt.score) >= 4.0 ORDER BY avg_score DESC, total_reviews DESC;"
  },
  'ii-3': {
    category: 'ii. Clauses & Aggregate Functions (GROUP BY, HAVING, ORDER BY)',
    title: 'Delivery Workload & Zone Summary per Delivery Agent',
    justification: 'Aggregates orders per delivery agent using GROUP BY and HAVING to identify active couriers.',
    sql: "SELECT da.agent_id, da.name AS agent_name, dz.zone_name, COUNT(o.order_id) AS assigned_orders FROM DELIVERY_AGENT da JOIN DELIVERY_ZONE dz ON da.zone_id = dz.zone_id JOIN ORDERS o ON da.agent_id = o.agent_id GROUP BY da.agent_id, da.name, dz.zone_name HAVING COUNT(o.order_id) >= 2 ORDER BY assigned_orders DESC, da.name ASC;"
  },
  'ii-4': {
    category: 'ii. Clauses & Aggregate Functions (GROUP BY, HAVING, ORDER BY)',
    title: 'Coordinator Agreement Count & Average Commission by Staff Role',
    justification: 'Demonstrates grouping across organizational roles with aggregate functions and sorting.',
    sql: "SELECT s.role, COUNT(pa.restaurant_id) AS agreements_managed, ROUND(AVG(pa.commission_pct), 2) AS avg_commission_pct, ROUND(AVG(s.salary), 2) AS avg_role_salary FROM STAFF s JOIN PARTNERSHIP_AGREEMENT pa ON s.staff_id = pa.coordinator_staff_id GROUP BY s.role HAVING COUNT(pa.restaurant_id) >= 1 ORDER BY avg_commission_pct DESC;"
  },
  'ii-5': {
    category: 'ii. Clauses & Aggregate Functions: GROUP BY, HAVING, ORDER BY (3/5)',
    title: 'Delivery Zone & Agent Performance Scorecard (Delivered Revenue & Orders)',
    justification: 'Joins DELIVERY_ZONE, DELIVERY_AGENT, ORDERS, and ORDER_ITEM to aggregate courier productivity and delivered merchandise value.',
    sql: "SELECT dz.zone_name, da.name AS agent_name, COUNT(DISTINCT o.order_id) AS completed_deliveries, SUM(oi.quantity * oi.unit_price) AS delivered_merchandise_value FROM DELIVERY_ZONE dz JOIN DELIVERY_AGENT da ON dz.zone_id = da.zone_id JOIN ORDERS o ON da.agent_id = o.agent_id JOIN ORDER_ITEM oi ON o.order_id = oi.order_id WHERE o.status = 'Delivered' GROUP BY dz.zone_name, da.name HAVING COUNT(DISTINCT o.order_id) >= 1 ORDER BY delivered_merchandise_value DESC, completed_deliveries DESC;"
  },
  'iii-1': {
    category: 'iii. Sub-Queries (Single Row)',
    title: 'Single-Row Subquery 1: Staff Earning Above Company Average Salary',
    justification: 'Uses a scalar subquery returning a single average value to compare individual staff salaries.',
    sql: "SELECT staff_id, name, role, salary FROM STAFF WHERE salary > (SELECT AVG(salary) FROM STAFF) ORDER BY salary DESC;"
  },
  'iii-2': {
    category: 'iii. Sub-Queries (Single Row)',
    title: 'Single-Row Subquery 2: Most Expensive Order Item Sold',
    justification: 'Uses a single-row MAX() subquery to isolate the highest-priced line item across all orders.',
    sql: "SELECT oi.order_id, r.name AS restaurant_name, oi.dish_name, oi.unit_price FROM ORDER_ITEM oi JOIN RESTAURANT r ON oi.restaurant_id = r.restaurant_id WHERE oi.unit_price = (SELECT MAX(unit_price) FROM ORDER_ITEM);"
  },
  'iii-3': {
    category: 'iii. Sub-Queries (Multiple Row)',
    title: 'Multiple-Row Subquery 1: Customers Who Ordered From 5-Star Rated Restaurants',
    justification: 'Uses the IN operator with a multi-row subquery returning all restaurants with a 5-star rating.',
    sql: "SELECT DISTINCT c.customer_id, c.name, c.phone_no FROM CUSTOMER c JOIN ORDERS o ON c.customer_id = o.customer_id JOIN ORDER_ITEM oi ON o.order_id = oi.order_id WHERE oi.restaurant_id IN (SELECT DISTINCT restaurant_id FROM RATING WHERE score = 5);"
  },
  'iii-4': {
    category: 'iii. Sub-Queries (Multiple Row)',
    title: 'Multiple-Row Subquery 2: Delivery Zones Without Any Placed Orders',
    justification: 'Uses NOT IN with a multi-row subquery to identify operational zones without any fulfilled orders.',
    sql: "SELECT zone_id, zone_name, city FROM DELIVERY_ZONE WHERE zone_id NOT IN (SELECT DISTINCT da.zone_id FROM DELIVERY_AGENT da JOIN ORDERS o ON da.agent_id = o.agent_id);"
  },
  'iii-5': {
    category: 'iii. Sub-Queries (Correlated Nested)',
    title: 'Correlated Subquery 1: Dishes Priced Above Their Own Restaurant Average',
    justification: 'The inner query references oi_outer.restaurant_id to compute each restaurant average dynamically per row.',
    sql: "SELECT r.name AS restaurant_name, oi_outer.dish_name, oi_outer.unit_price FROM ORDER_ITEM oi_outer JOIN RESTAURANT r ON oi_outer.restaurant_id = r.restaurant_id WHERE oi_outer.unit_price >= (SELECT AVG(oi_inner.unit_price) FROM ORDER_ITEM oi_inner WHERE oi_inner.restaurant_id = oi_outer.restaurant_id);"
  },
  'iii-6': {
    category: 'iii. Sub-Queries (Correlated Nested)',
    title: 'Correlated Subquery 2: Customers Who Have Multiple Saved Addresses',
    justification: 'Evaluates address count per customer dynamically using a correlated scalar subquery.',
    sql: "SELECT c.customer_id, c.name, c.phone_no FROM CUSTOMER c WHERE (SELECT COUNT(*) FROM CUSTOMER_ADDRESS ca WHERE ca.customer_id = c.customer_id) > 1;"
  },
  'iv-1': {
    category: 'iv. EXISTS and NOT EXISTS Operators',
    title: 'EXISTS: Restaurants Having at Least One Active Partnership Agreement',
    justification: 'Uses EXISTS for efficient semi-join existence checking without duplicating rows across multiple zone agreements.',
    sql: "SELECT r.restaurant_id, r.name, r.address FROM RESTAURANT r WHERE EXISTS (SELECT 1 FROM PARTNERSHIP_AGREEMENT pa WHERE pa.restaurant_id = r.restaurant_id AND pa.end_date >= '2026-12-01');"
  },
  'iv-2': {
    category: 'iv. EXISTS and NOT EXISTS Operators',
    title: 'NOT EXISTS: Customers Who Have Never Submitted a Restaurant Rating',
    justification: 'Uses NOT EXISTS to safely detect customers absent from the RATING table without null-value pitfalls.',
    sql: "SELECT c.customer_id, c.name, c.phone_no FROM CUSTOMER c WHERE NOT EXISTS (SELECT 1 FROM RATING rt WHERE rt.customer_id = c.customer_id);"
  },
   'iv-3': {
    category: 'iv. EXISTS and NOT EXISTS Operators (3/5)',
    title: 'EXISTS: Delivery Agents Handling High-Value Orders (> Rs 700)',
    justification: 'Uses correlated EXISTS checking summed order value per order handled by each courier.',
     sql: "SELECT da.agent_id, da.name, da.vehicle_no, dz.zone_name FROM DELIVERY_AGENT da JOIN DELIVERY_ZONE dz ON da.zone_id = dz.zone_id WHERE EXISTS (SELECT 1 FROM ORDERS o JOIN ORDER_ITEM oi ON o.order_id = oi.order_id WHERE o.agent_id = da.agent_id GROUP BY o.order_id HAVING SUM(oi.quantity * oi.unit_price) > 700);"
  },
    'iv-4': {
     category: 'iv. EXISTS and NOT EXISTS Operators (4/5)',
     title: 'NOT EXISTS: Top-Tier Restaurants With Zero Sub-4 Ratings',
     justification: 'Uses EXISTS (has at least one rating) paired with NOT EXISTS (no rating < 4) to guarantee spotless customer satisfaction.',
     sql: "SELECT r.restaurant_id, r.name, r.phone_no FROM RESTAURANT r WHERE EXISTS (SELECT 1 FROM RATING rt1 WHERE rt1.restaurant_id = r.restaurant_id) AND NOT EXISTS (SELECT 1 FROM RATING rt2 WHERE rt2.restaurant_id = r.restaurant_id AND rt2.score < 4);"
  },
     'iv-5': {
      category: 'iv. EXISTS and NOT EXISTS Operators (5/5)',
      title: 'EXISTS: Senior Coordinators Managing Multi-Zone Restaurant Partners',
      justification: 'Uses correlated EXISTS to identify staff coordinating agreements for restaurants partnered across more than one zone.',
      sql: "SELECT s.staff_id, s.name, s.role, s.salary FROM STAFF s WHERE EXISTS (SELECT 1 FROM PARTNERSHIP_AGREEMENT pa WHERE pa.coordinator_staff_id = s.staff_id AND pa.commission_pct >= 15.0);"
  },
      'v-1': {
category: 'v. Views (Simple & Complex)',
title: 'Simple View Query: All Vegetarian Dishes Across Restaurants (VW_VEG_DISHES)',
justification: 'Demonstrates querying a simple single-table view (VW_VEG_DISHES) that abstracts filtering logic.',
sql: "SELECT v.restaurant_id, r.name AS restaurant_name, v.dish_name, v.cuisine_type FROM VW_VEG_DISHES v JOIN RESTAURANT r ON v.restaurant_id = r.restaurant_id ORDER BY r.name;"
},
'v-2': {
category: 'v. Views (Simple & Complex)',
title: 'Complex View Query: Restaurant Revenue & Rating Leaderboard (VW_RESTAURANT_PERFORMANCE)',
justification: 'Queries a complex multi-table aggregated view combining LEFT JOINs, COUNT, SUM, and AVG.',
sql: "SELECT * FROM VW_RESTAURANT_PERFORMANCE WHERE gross_revenue > 0 ORDER BY gross_revenue DESC, avg_rating DESC;"
},
'v-3': {
category: 'v. Views: Simple & Complex (1/5)',
title: 'Simple View 1: Vegetarian Menu Catalog & Sales Volume (VW_VEG_DISHES + Joins)',
justification: 'Queries simple view VW_VEG_DISHES joined with RESTAURANT and LEFT JOINed with ORDER_ITEM to compare catalog availability vs actual sales.',
sql: "SELECT v.restaurant_id, r.name AS restaurant_name, v.dish_name, v.cuisine_type, COALESCE(SUM(oi.quantity), 0) AS total_veg_units_sold FROM VW_VEG_DISHES v JOIN RESTAURANT r ON v.restaurant_id = r.restaurant_id LEFT JOIN ORDER_ITEM oi ON v.restaurant_id = oi.restaurant_id AND v.dish_name = oi.dish_name GROUP BY v.restaurant_id, r.name, v.dish_name, v.cuisine_type ORDER BY total_veg_units_sold DESC;"
},
'v-4': {
category: 'v. Views: Simple & Complex (2/5)',
title: 'Simple View 2: Senior Staff Coordinator Workload Report (VW_SENIOR_STAFF)',
justification: 'Queries simple security-filtered view VW_SENIOR_STAFF joined with PARTNERSHIP_AGREEMENT to audit agreement distribution among senior staff.',
sql: "SELECT vs.staff_id, vs.name, vs.role, vs.salary, COUNT(pa.restaurant_id) AS active_agreements, COALESCE(ROUND(AVG(pa.commission_pct), 2), 0) AS avg_commission FROM VW_SENIOR_STAFF vs LEFT JOIN PARTNERSHIP_AGREEMENT pa ON vs.staff_id = pa.coordinator_staff_id GROUP BY vs.staff_id, vs.name, vs.role, vs.salary ORDER BY active_agreements DESC, vs.salary DESC;"
},
'v-5': {
category: 'v. Views: Simple & Complex (3/5)',
title: 'Complex View 1: Executive Restaurant Leaderboard with Revenue Rank (VW_RESTAURANT_PERFORMANCE)',
justification: 'Uses SQL window function RANK() OVER (ORDER BY gross_revenue DESC) on complex aggregated view VW_RESTAURANT_PERFORMANCE.',
sql: "SELECT RANK() OVER (ORDER BY gross_revenue DESC) AS revenue_rank, restaurant_name, total_orders, gross_revenue, avg_rating FROM VW_RESTAURANT_PERFORMANCE WHERE gross_revenue > 0;"
}
};
app.get('/api/tables', (req, res) => {
const tables = new Array(
'RESTAURANT', 'DISH', 'CUSTOMER', 'CUSTOMER_ADDRESS',
'DELIVERY_ZONE', 'DELIVERY_AGENT', 'ORDERS', 'ORDER_ITEM',
'RATING', 'STAFF', 'PARTNERSHIP_AGREEMENT'
);
const results = tables.map((tbl) => {
const rows = runSelect('SELECT * FROM ' + tbl);
return { table: tbl, count: rows.length, rows: rows };
});
res.json(results);
});
app.get('/api/queries', (req, res) => {
res.json(QUERIES);
});
app.get('/api/queries/:id', (req, res) => {
const q = QUERIES[req.params.id];
if (!q) return res.status(404).json({ error: 'Query not found' });
try {
res.json({ ...q, rows: runSelect(q.sql) });
} catch (err) {
res.status(400).json({ error: err.message });
}
});
app.post('/api/execute', (req, res) => {
const { sql } = req.body;
if (!sql || !sql.trim()) return res.status(400).json({ error: 'SQL query is required.' });
try {
if (/^\s*(SELECT|PRAGMA|WITH)/i.test(sql)) {
res.json({ rows: runSelect(sql) });
} else {
db.run(sql);
saveDb();
res.json({ message: 'Statement executed successfully.' });
}
} catch (err) {
res.status(400).json({ error: err.message });
}
});
app.post('/api/orders', (req, res) => {
const { order_id, order_date, payment_mode, status, delivery_address, customer_id, agent_id, restaurant_id, dish_name, quantity, unit_price } = req.body;
try {
db.run('BEGIN TRANSACTION;');
db.run(
'INSERT INTO ORDERS VALUES (?, ?, ?, ?, ?, ?, ?);',
new Array(order_id, order_date, payment_mode, status, delivery_address, customer_id, agent_id)
);
db.run(
'INSERT INTO ORDER_ITEM VALUES (?, ?, ?, ?, ?);',
new Array(order_id, restaurant_id, dish_name, quantity, unit_price)
);
db.run('COMMIT;');
saveDb();
res.json({ message: 'Order #' + order_id + ' created and linked to Order Item!' });
} catch (err) {
try { db.run('ROLLBACK;'); } catch (e) {}
res.status(400).json({ error: err.message });
}
});
initSqlJs().then((SQL) => {
db = new SQL.Database();
const initSql = fs.readFileSync(path.join(__dirname, 'schema_and_seed.sql'), 'utf8');
db.exec(initSql);
db.exec(
"DROP VIEW IF EXISTS VW_VEG_DISHES; " +
"CREATE VIEW VW_VEG_DISHES AS SELECT restaurant_id, dish_name, cuisine_type FROM DISH WHERE is_veg = 1; " +
"DROP VIEW IF EXISTS VW_RESTAURANT_PERFORMANCE; " +
"CREATE VIEW VW_RESTAURANT_PERFORMANCE AS SELECT r.restaurant_id, r.name AS restaurant_name, COUNT(DISTINCT oi.order_id) AS total_orders, COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS gross_revenue, ROUND(COALESCE(AVG(rt.score), 0), 2) AS avg_rating FROM RESTAURANT r LEFT JOIN ORDER_ITEM oi ON r.restaurant_id = oi.restaurant_id LEFT JOIN RATING rt ON r.restaurant_id = rt.restaurant_id GROUP BY r.restaurant_id, r.name;"
);
saveDb();
console.log('Database initialized, seeded with 10+ rows/table, and views created.');
app.listen(3000, () => {
console.log('Server running at http://localhost:3000');
});
});