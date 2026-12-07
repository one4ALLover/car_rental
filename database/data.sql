
USE carshop;
SET NAMES utf8mb4;

INSERT INTO mark (mark_name) VALUES 
('Toyota'),
('BMW'),
('Mercedes'),
('Ford'),
('Kia');

INSERT INTO type (type_name) VALUES 
('Легковой автомобиль'),
('Кроссовер'),
('Внедорожник'),
('Микроавтобус'),
('Пикап'),
('Грузовик');

INSERT INTO auto (
    cost, year, mark_id, type_id,
    model, plate_number, daily_rate
) VALUES 
(1500000, 2020, 1, 1, 'Camry', 'А123АА58', 4500),
(3500000, 2021, 2, 2, 'X5', 'В234ВВ58', 8500),
(4000000, 2019, 3, 3, 'G-Class', 'Е345ЕЕ58', 12000),
(1800000, 2022, 4, 1, 'Focus', 'К456КК58', 3500),
(1200000, 2020, 5, 2, 'Sportage', 'М567ММ58', 4000),
(2500000, 2018, 3, 4, 'Vito', 'Н678НН58', 6000);

INSERT INTO client (
    name, phone, address, loyal_status, discount
) VALUES 
('Иванов Иван', '89171234567', 'г. Пенза, ул. Ленина 1', 1, 10),
('Петров Петр', '89172345678', 'г. Пенза, ул. Советская 2', 0, 0),
('Сидорова Анна', '89173456789', 'г. Пенза, ул. Московская 3', 1, 15),
('Козлов Дмитрий', '89174567890', 'г. Пенза, ул. Пушкина 4', 0, 0),
('Васильева Мария', '89175678901', 'г. Пенза, ул. Гоголя 5', 1, 10),
('Смирнов Алексей', '89176789012', 'г. Пенза, ул. Кирова 6', 0, 0),
('Морозов Сергей', '89177890123', 'г. Пенза, ул. Баумана 7', 1, 15);

-- Завершённые заказы
INSERT INTO orrder (
    issue_date, return_date, auto_id, client_id,
    result, status, actual_return_date, daily_rate
) VALUES 
('2025-10-01', '2025-10-03', 1, 1, 0, 'completed', '2025-10-03', 4500),
('2025-10-02', '2025-10-05', 2, 2, 0, 'completed', '2025-10-05', 8500),
('2025-10-03', '2025-10-07', 3, 3, 0, 'completed', '2025-10-07', 12000),
('2025-10-04', '2025-10-08', 4, 4, 0, 'completed', '2025-10-08', 3500),
('2025-10-05', '2025-10-09', 5, 5, 0, 'completed', '2025-10-09', 4000);

INSERT INTO fine (type, cost) VALUES 
('Повреждение ЛКП', 5000),
('Повреждение деталей', 10000),
('Порча салона автомобиля', 7000),
('Повреждение оптики', 8000),
('Порча запчастей клиента', 15000);

INSERT INTO fine_order (order_id, fine_id) VALUES 
(1, 1),
(2, 3),
(3, 2),
(4, 4),
(5, 5);

-- Действующая аренда
INSERT INTO orrder (
    issue_date, return_date, auto_id, client_id,
    result, status, daily_rate
) VALUES (
    DATE_SUB(CURDATE(), INTERVAL 1 DAY),
    DATE_ADD(CURDATE(), INTERVAL 2 DAY),
    1, 1, 0, 'active', 4500
);

-- Предстоящая подтверждённая аренда
INSERT INTO orrder (
    issue_date, return_date, auto_id, client_id,
    result, status, daily_rate
) VALUES (
    DATE_ADD(CURDATE(), INTERVAL 3 DAY),
    DATE_ADD(CURDATE(), INTERVAL 5 DAY),
    2, 1, 0, 'approved', 8500
);

-- Заявка, ожидающая подтверждения
INSERT INTO orrder (
    issue_date, return_date, auto_id, client_id,
    result, status, daily_rate
) VALUES (
    DATE_ADD(CURDATE(), INTERVAL 1 DAY),
    DATE_ADD(CURDATE(), INTERVAL 4 DAY),
    3, 3, 0, 'pending', 12000
);
