CREATE DATABASE carshop CHARACTER SET utf8mb4;
USE carshop;
SET NAMES utf8mb4;
CREATE TABLE mark (
	mark_id INT PRIMARY KEY AUTO_INCREMENT,
	mark_name VARCHAR (20)
	) ENGINE=InnoDB;

CREATE TABLE type (
	type_id INT PRIMARY KEY AUTO_INCREMENT,
	type_name VARCHAR (20) NOT NULL
	) ENGINE=InnoDB;

CREATE TABLE auto (
    auto_id INT PRIMARY KEY AUTO_INCREMENT,
    cost DECIMAL(12,2),
    year INT,
	mark_id INT NOT NULL,
	type_id INT NOT NULL,
    model VARCHAR(50) NOT NULL,
    plate_number VARCHAR(15) NOT NULL UNIQUE,
    daily_rate DECIMAL(10,2) NOT NULL CHECK (daily_rate > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (mark_id) REFERENCES mark (mark_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (type_id) REFERENCES type (type_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE client (
	client_id INT PRIMARY KEY AUTO_INCREMENT,
	name VARCHAR (30),
	phone VARCHAR (12),
	address VARCHAR (30),
	loyal_status BOOL NOT NULL DEFAULT FALSE,
	discount INT NOT NULL DEFAULT 0 CHECK (discount BETWEEN 0 AND 100)
	) ENGINE=InnoDB;

CREATE TABLE orrder (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    issue_date DATE NOT NULL,
    return_date DATE NOT NULL,
    auto_id INT NOT NULL,
    client_id INT NOT NULL,
    result DECIMAL(12,2) NOT NULL,

    status ENUM(
        'pending',
        'approved',
        'active',
        'completed',
        'rejected',
        'cancelled'
    ) NOT NULL DEFAULT 'pending',

    actual_return_date DATE DEFAULT NULL,
    daily_rate DECIMAL(10,2) NOT NULL CHECK (daily_rate > 0),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (return_date > issue_date),

    FOREIGN KEY (auto_id) REFERENCES auto (auto_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (client_id) REFERENCES client (client_id) ON DELETE RESTRICT ON UPDATE CASCADE,

    INDEX idx_order_booking (auto_id, status, issue_date, return_date)
) ENGINE=InnoDB;

CREATE TABLE fine (
	fine_id INT PRIMARY KEY AUTO_INCREMENT,
	type VARCHAR (30),
	cost DECIMAL (10,2)
	) ENGINE=InnoDB;
	
CREATE TABLE fine_order (
    order_id INT,
    fine_id INT,

    PRIMARY KEY (order_id, fine_id),

    FOREIGN KEY (order_id) REFERENCES orrder (order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (fine_id) REFERENCES fine (fine_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;


