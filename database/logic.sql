
USE carshop;

DELIMITER $$

-- Расчёт стоимости аренды с учётом скидки
CREATE TRIGGER before_insert_update_order
BEFORE INSERT ON orrder
FOR EACH ROW
BEGIN
    DECLARE client_discount INT;

    SELECT discount INTO client_discount
    FROM client
    WHERE client_id = NEW.client_id;

    SET NEW.result = ROUND(
        DATEDIFF(NEW.return_date, NEW.issue_date)
        * NEW.daily_rate
        * (100 - COALESCE(client_discount, 0)) / 100,
        2
    );
END$$

-- Начисление штрафа
CREATE TRIGGER after_insert_fine_order
AFTER INSERT ON fine_order
FOR EACH ROW
BEGIN
    DECLARE fine_cost DECIMAL(10,2);

    SELECT cost INTO fine_cost
    FROM fine
    WHERE fine_id = NEW.fine_id;

    UPDATE orrder
    SET result = result + fine_cost
    WHERE order_id = NEW.order_id;
END$$

DELIMITER ;

-- Статистика по клиентам
CREATE VIEW client_income AS
SELECT
    c.client_id,
    c.name,
    COUNT(o.order_id) AS order_count,
    COALESCE(SUM(o.result), 0) AS total
FROM client c
LEFT JOIN orrder o
    ON o.client_id = c.client_id
    AND o.status = 'completed'
GROUP BY c.client_id, c.name;

-- Популярность автомобилей
CREATE VIEW auto_popularity AS
SELECT
    a.auto_id,
    m.mark_name,
    a.model,
    t.type_name,
    a.year,
    COUNT(o.order_id) AS order_count
FROM auto a
JOIN mark m ON m.mark_id = a.mark_id
JOIN type t ON t.type_id = a.type_id
LEFT JOIN orrder o
    ON o.auto_id = a.auto_id
    AND o.status = 'completed'
GROUP BY
    a.auto_id,
    m.mark_name,
    a.model,
    t.type_name,
    a.year;

DELIMITER $$

-- Получение итоговой стоимости заказа
CREATE PROCEDURE calculate_order_total(
    IN order_id_param INT,
    OUT final_total DECIMAL(12,2)
)
BEGIN
    SELECT result INTO final_total
    FROM orrder
    WHERE order_id = order_id_param;
END$$

-- Получение подробной информации о заказе
CREATE PROCEDURE get_order_details(
    IN order_id_param INT
)
BEGIN
    SELECT
        o.order_id,
        m.mark_name,
        a.model,
        a.plate_number,
        t.type_name,
        a.year,
        o.issue_date,
        o.return_date,
        o.actual_return_date,
        o.status,
        o.daily_rate,
        c.name AS client,
        c.phone,
        o.result AS final_amount,
        (
            SELECT COALESCE(SUM(f.cost), 0)
            FROM fine_order fo
            JOIN fine f ON f.fine_id = fo.fine_id
            WHERE fo.order_id = o.order_id
        ) AS fines_total
    FROM orrder o
    JOIN auto a ON o.auto_id = a.auto_id
    JOIN mark m ON m.mark_id = a.mark_id
    JOIN type t ON a.type_id = t.type_id
    JOIN client c ON c.client_id = o.client_id
    WHERE o.order_id = order_id_param;
END$$

DELIMITER ;
