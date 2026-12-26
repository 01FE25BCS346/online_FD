PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS PARTNERSHIP_AGREEMENT;
DROP TABLE IF EXISTS STAFF;
DROP TABLE IF EXISTS RATING;
DROP TABLE IF EXISTS ORDER_ITEM;
DROP TABLE IF EXISTS ORDERS;
DROP TABLE IF EXISTS DELIVERY_AGENT;
DROP TABLE IF EXISTS DELIVERY_ZONE;
DROP TABLE IF EXISTS CUSTOMER_ADDRESS;
DROP TABLE IF EXISTS CUSTOMER;
DROP TABLE IF EXISTS DISH;
DROP TABLE IF EXISTS RESTAURANT;

CREATE TABLE RESTAURANT (
    restaurant_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    phone_no TEXT NOT NULL UNIQUE
);

CREATE TABLE DISH (
    restaurant_id INTEGER NOT NULL,
    dish_name TEXT NOT NULL,
    cuisine_type TEXT NOT NULL,
    is_veg INTEGER NOT NULL CHECK (is_veg IN (0, 1)),
    PRIMARY KEY (restaurant_id, dish_name),
    FOREIGN KEY (restaurant_id) REFERENCES RESTAURANT(restaurant_id) ON DELETE CASCADE
);

CREATE TABLE CUSTOMER (
    customer_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    phone_no TEXT NOT NULL UNIQUE
);

CREATE TABLE CUSTOMER_ADDRESS (
    customer_id INTEGER NOT NULL,
    address TEXT NOT NULL,
    PRIMARY KEY (customer_id, address),
    FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id) ON DELETE CASCADE
);

CREATE TABLE DELIVERY_ZONE (
    zone_id INTEGER PRIMARY KEY,
    zone_name TEXT NOT NULL,
    city TEXT NOT NULL
);

CREATE TABLE DELIVERY_AGENT (
    agent_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    phone_no TEXT NOT NULL UNIQUE,
    vehicle_no TEXT NOT NULL UNIQUE,
    zone_id INTEGER NOT NULL,
    FOREIGN KEY (zone_id) REFERENCES DELIVERY_ZONE(zone_id)
);

CREATE TABLE ORDERS (
    order_id INTEGER PRIMARY KEY,
    order_date TEXT NOT NULL,
    payment_mode TEXT NOT NULL CHECK (payment_mode IN ('UPI', 'Card', 'Cash', 'Wallet')),
    status TEXT NOT NULL CHECK (status IN ('Placed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled')),
    delivery_address TEXT NOT NULL,
    customer_id INTEGER NOT NULL,
    agent_id INTEGER NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id),
    FOREIGN KEY (agent_id) REFERENCES DELIVERY_AGENT(agent_id)
);

CREATE TABLE ORDER_ITEM (
    order_id INTEGER NOT NULL,
    restaurant_id INTEGER NOT NULL,
    dish_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price REAL NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (order_id, restaurant_id, dish_name),
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id, dish_name) REFERENCES DISH(restaurant_id, dish_name)
);

CREATE TABLE RATING (
    customer_id INTEGER NOT NULL,
    restaurant_id INTEGER NOT NULL,
    score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
    review_comment TEXT,
    PRIMARY KEY (customer_id, restaurant_id),
    FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id),
    FOREIGN KEY (restaurant_id) REFERENCES RESTAURANT(restaurant_id)
);

CREATE TABLE STAFF (
    staff_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    salary REAL NOT NULL CHECK (salary > 0)
);

CREATE TABLE PARTNERSHIP_AGREEMENT (
    restaurant_id INTEGER NOT NULL,
    zone_id INTEGER NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    commission_pct REAL NOT NULL CHECK (commission_pct BETWEEN 0 AND 100),
    coordinator_staff_id INTEGER NOT NULL,
    PRIMARY KEY (restaurant_id, zone_id, start_date),
    FOREIGN KEY (restaurant_id) REFERENCES RESTAURANT(restaurant_id),
    FOREIGN KEY (zone_id) REFERENCES DELIVERY_ZONE(zone_id),
    FOREIGN KEY (coordinator_staff_id) REFERENCES STAFF(staff_id)
);

INSERT INTO RESTAURANT VALUES
(1, 'Spice Garden', '12 MG Road, Bengaluru', '9845001001'),
(2, 'Pasta Palace', '45 Indiranagar, Bengaluru', '9845001002'),
(3, 'Dragon Wok', '88 Koramangala, Bengaluru', '9845001003'),
(4, 'Dosa Plaza', '19 Jayanagar, Bengaluru', '9845001004'),
(5, 'Burger Barn', '77 Whitefield, Bengaluru', '9845001005'),
(6, 'Kebab Kingdom', '33 Frazer Town, Bengaluru', '9845001006'),
(7, 'Green Bowl', '51 HSR Layout, Bengaluru', '9845001007'),
(8, 'Taco Fiesta', '64 Church Street, Bengaluru', '9845001008'),
(9, 'Royal Biryani', '90 Malleshwaram, Bengaluru', '9845001009'),
(10, 'Sushi Zen', '102 UB City, Bengaluru', '9845001010');

INSERT INTO DISH VALUES
(1, 'Paneer Tikka', 'North Indian', 1),
(1, 'Butter Chicken', 'North Indian', 0),
(2, 'Margherita Pizza', 'Italian', 1),
(2, 'Alfredo Pasta', 'Italian', 1),
(3, 'Veg Hakka Noodles', 'Chinese', 1),
(3, 'Chilli Chicken', 'Chinese', 0),
(4, 'Masala Dosa', 'South Indian', 1),
(5, 'Classic Cheeseburger', 'American', 0),
(6, 'Mutton Seekh Kebab', 'Mughlai', 0),
(7, 'Quinoa Avocado Salad', 'Continental', 1),
(8, 'Bean Burrito', 'Mexican', 1),
(9, 'Hyderabadi Dum Biryani', 'Mughlai', 0),
(10, 'Salmon Nigiri', 'Japanese', 0);

INSERT INTO CUSTOMER VALUES
(1, 'Aarav Sharma', '9900112201'),
(2, 'Diya Nair', '9900112202'),
(3, 'Rohan Verma', '9900112203'),
(4, 'Ananya Rao', '9900112204'),
(5, 'Vikram Joshi', '9900112205'),
(6, 'Meera Iyer', '9900112206'),
(7, 'Karthik Hegde', '9900112207'),
(8, 'Sneha Patil', '9900112208'),
(9, 'Aditya Kulkarni', '9900112209'),
(10, 'Priya Menon', '9900112210');

INSERT INTO CUSTOMER_ADDRESS VALUES
(1, 'Flat 101, Palm Meadows, Whitefield'),
(1, 'Tech Park Tower B, Outer Ring Road'),
(2, '22, 4th Block, Koramangala'),
(3, '89, 12th Main, Indiranagar'),
(4, '14, 3rd Block, Jayanagar'),
(4, 'Infosys Campus, Electronic City'),
(5, '56, Sector 2, HSR Layout'),
(6, '78, Sankey Road, Sadashivanagar'),
(7, '11, Vidyanagar, Hubballi'),
(8, '34, Richmond Town, Bengaluru'),
(9, '67, BTM 2nd Stage, Bengaluru'),
(10, '91, Residency Road, Bengaluru');

INSERT INTO DELIVERY_ZONE VALUES
(1, 'Central CBD', 'Bengaluru'),
(2, 'Indiranagar East', 'Bengaluru'),
(3, 'Koramangala South', 'Bengaluru'),
(4, 'Jayanagar Core', 'Bengaluru'),
(5, 'Whitefield IT Hub', 'Bengaluru'),
(6, 'HSR Sector Zone', 'Bengaluru'),
(7, 'North Malleshwaram', 'Bengaluru'),
(8, 'Electronic City Phase 1', 'Bengaluru'),
(9, 'Vidyanagar Central', 'Hubballi'),
(10, 'Gokul Road Zone', 'Hubballi');

INSERT INTO DELIVERY_AGENT VALUES
(1, 'Suresh Kumar', '9740003001', 'KA01AB1001', 1),
(2, 'Ramesh Babu', '9740003002', 'KA01AB1002', 2),
(3, 'Manjunath S', '9740003003', 'KA01AB1003', 3),
(4, 'Prakash Gowda', '9740003004', 'KA01AB1004', 4),
(5, 'Naveen Shetty', '9740003005', 'KA01AB1005', 5),
(6, 'Deepak Naik', '9740003006', 'KA01AB1006', 6),
(7, 'Santosh R', '9740003007', 'KA01AB1007', 7),
(8, 'Vinay Kulkarni', '9740003008', 'KA01AB1008', 8),
(9, 'Basavaraj M', '9740003009', 'KA25CD2001', 9),
(10, 'Girish Desai', '9740003010', 'KA25CD2002', 10);

INSERT INTO ORDERS VALUES
(101, '2026-12-01', 'UPI', 'Delivered', 'Flat 101, Palm Meadows, Whitefield', 1, 5),
(102, '2026-12-02', 'Card', 'Delivered', '22, 4th Block, Koramangala', 2, 3),
(103, '2026-12-03', 'UPI', 'Delivered', '89, 12th Main, Indiranagar', 3, 2),
(104, '2026-12-04', 'Cash', 'Delivered', '14, 3rd Block, Jayanagar', 4, 4),
(105, '2026-12-05', 'Wallet', 'Delivered', '56, Sector 2, HSR Layout', 5, 6),
(106, '2026-12-06', 'UPI', 'Delivered', '78, Sankey Road, Sadashivanagar', 6, 7),
(107, '2026-12-07', 'Card', 'Delivered', 'Tech Park Tower B, Outer Ring Road', 1, 5),
(108, '2026-12-08', 'UPI', 'Delivered', '34, Richmond Town, Bengaluru', 8, 1),
(109, '2026-12-09', 'Card', 'Out for Delivery', '67, BTM 2nd Stage, Bengaluru', 9, 3),
(110, '2026-12-10', 'UPI', 'Preparing', '91, Residency Road, Bengaluru', 10, 1),
(111, '2026-12-11', 'Cash', 'Cancelled', '22, 4th Block, Koramangala', 2, 3),
(112, '2026-12-12', 'UPI', 'Delivered', '89, 12th Main, Indiranagar', 3, 2);

INSERT INTO ORDER_ITEM VALUES
(101, 1, 'Paneer Tikka', 2, 280.00),
(101, 1, 'Butter Chicken', 1, 350.00),
(102, 3, 'Veg Hakka Noodles', 2, 220.00),
(102, 3, 'Chilli Chicken', 1, 290.00),
(103, 2, 'Margherita Pizza', 2, 400.00),
(104, 4, 'Masala Dosa', 3, 120.00),
(105, 7, 'Quinoa Avocado Salad', 2, 340.00),
(106, 9, 'Hyderabadi Dum Biryani', 2, 380.00),
(107, 5, 'Classic Cheeseburger', 3, 260.00),
(108, 6, 'Mutton Seekh Kebab', 2, 420.00),
(108, 8, 'Bean Burrito', 1, 250.00),
(109, 10, 'Salmon Nigiri', 2, 650.00),
(110, 2, 'Alfredo Pasta', 1, 360.00),
(111, 4, 'Masala Dosa', 2, 120.00),
(112, 1, 'Paneer Tikka', 3, 280.00);

INSERT INTO RATING VALUES
(1, 1, 5, 'Amazing Paneer Tikka and fast delivery!'),
(2, 3, 4, 'Good noodles, slightly spicy.'),
(3, 2, 5, 'Best Margherita pizza in town.'),
(4, 4, 4, 'Crispy dosa and fresh chutney.'),
(5, 7, 5, 'Super healthy and fresh salad.'),
(6, 9, 5, 'Authentic dum biryani flavor.'),
(1, 5, 3, 'Burger was okay, fries were cold.'),
(8, 6, 4, 'Tender kebabs, great packaging.'),
(3, 1, 5, 'Consistently great North Indian food.'),
(9, 10, 4, 'Fresh sushi, slightly pricey.');

INSERT INTO STAFF VALUES
(1, 'Arjun Mehta', 'Partnership Manager', 85000.00),
(2, 'Kavita Nair', 'Zone Coordinator', 62000.00),
(3, 'Siddharth Roy', 'Senior Operations Lead', 92000.00),
(4, 'Neha Gupta', 'Account Executive', 55000.00),
(5, 'Prashanth K', 'Regional Manager', 110000.00),
(6, 'Divya Menon', 'Zone Coordinator', 60000.00),
(7, 'Harish Bhat', 'Account Executive', 54000.00),
(8, 'Pooja Hegde', 'Partnership Manager', 82000.00),
(9, 'Rakesh Jain', 'Compliance Officer', 70000.00),
(10, 'Shweta Rao', 'Operations Analyst', 65000.00);

INSERT INTO PARTNERSHIP_AGREEMENT VALUES
(1, 1, '2025-01-01', '2027-12-31', 15.0, 1),
(1, 5, '2025-06-01', '2027-05-31', 18.0, 3),
(2, 2, '2025-02-01', '2026-12-31', 14.5, 2),
(3, 3, '2025-03-15', '2027-03-14', 16.0, 4),
(4, 4, '2025-01-10', '2026-12-31', 12.0, 6),
(5, 5, '2025-04-01', '2027-03-31', 17.5, 5),
(6, 1, '2025-05-01', '2027-04-30', 15.5, 8),
(7, 6, '2025-07-01', '2027-06-30', 14.0, 2),
(8, 1, '2025-08-01', '2027-07-31', 16.5, 7),
(9, 7, '2025-09-01', '2027-08-31', 13.5, 9),
(10, 1, '2025-10-01', '2027-09-30', 20.0, 5);
