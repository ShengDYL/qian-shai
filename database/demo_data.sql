DELETE FROM alerts;
DELETE FROM reports;
DELETE FROM observations;
DELETE FROM users;
DELETE FROM accounts;

INSERT INTO accounts (account, name, email, password_hash, role, region, staff_name, bound_user_id, created_at, updated_at) VALUES
('superadmin', '系统管理员', 'demo_admin@example.com', 'plain:Admin@123', 'super_admin', '全国演示区', '系统管理员', NULL, datetime('now'), datetime('now')),
('orgadmin', '机构管理员A', 'demo_org@example.com', 'plain:Org@12345', 'org_admin', '南昌演示区', '机构管理员A', NULL, datetime('now'), datetime('now')),
('staff01', '服务人员A', 'demo_staff@example.com', 'plain:Staff@1234', 'staff', '南昌演示区', '服务人员A', NULL, datetime('now'), datetime('now')),
('family01', '家属账号A', 'demo_family@example.com', 'plain:Family@123', 'family', '南昌演示区', '服务人员A', 'U-10001', datetime('now'), datetime('now'));

INSERT INTO users (id, name, gender, age, phone, email, staff, region, status, risk_level, avatar_url, note, last_observe, composite_score, created_at, updated_at) VALUES
('U-10001', '测试用户001', '女', 72, '13800000000', 'demo001@example.com', '服务人员A', '南昌演示区', '重点关注', '中高', '/assets/images/avatar-demo-a.svg', '本数据为系统演示数据，不代表真实个体', datetime('now','-1 day'), 56, datetime('now','-20 day'), datetime('now')),
('U-10002', '测试用户002', '男', 76, '13800000001', 'demo002@example.com', '服务人员A', '南昌演示区', '轻度关注', '中', '/assets/images/avatar-demo-b.svg', '本数据为系统演示数据，不代表真实个体', datetime('now','-2 day'), 74, datetime('now','-18 day'), datetime('now')),
('U-10003', '示例老人A', '女', 69, '13800000002', 'demo003@example.com', '服务人员B', '西湖演示区', '稳定', '低', '/assets/images/avatar-demo-c.svg', '本数据为系统演示数据，不代表真实个体', datetime('now','-1 day'), 86, datetime('now','-17 day'), datetime('now')),
('U-10004', '示例老人B', '男', 79, '13800000003', 'demo004@example.com', '服务人员B', '东湖演示区', '轻度关注', '中', '/assets/images/avatar-demo-d.svg', '本数据为系统演示数据，不代表真实个体', datetime('now','-3 day'), 71, datetime('now','-16 day'), datetime('now'));

INSERT INTO observations (user_id, observed_at, gait_score, voice_score, eeg_score, composite_score, level, factors, suggestions) VALUES
('U-10001', datetime('now','-14 day'), 62, 59, 64, 62, '重点关注', '["步态稳定性波动","停顿频率偏高"]', '["建议48小时复测","固定时段观察"]'),
('U-10001', datetime('now','-7 day'), 58, 53, 57, 56, '重点关注', '["语速波动偏高","脑状态节律接近阈值"]', '["建议持续观察"]'),
('U-10001', datetime('now','-1 day'), 57, 52, 56, 56, '重点关注', '["多项指标连续偏移"]', '["建议结合专业咨询进一步确认"]'),
('U-10002', datetime('now','-14 day'), 73, 72, 76, 74, '轻度关注', '["语音流畅度临界"]', '["72小时复测"]'),
('U-10002', datetime('now','-7 day'), 75, 73, 74, 74, '轻度关注', '["停顿频率略高"]', '["持续跟踪"]'),
('U-10003', datetime('now','-10 day'), 84, 86, 88, 86, '稳定', '["整体处于参考区间"]', '["按周观察"]'),
('U-10004', datetime('now','-8 day'), 72, 68, 73, 71, '轻度关注', '["表达流畅度需关注"]', '["建议每周复测"]');

INSERT INTO reports (user_id, format, title, file_url, status, created_at) VALUES
('U-10001', 'pdf', '测试用户001 状态参考报告', '/reports/demo-report-u10001.pdf', 'completed', datetime('now','-1 day')),
('U-10002', 'docx', '测试用户002 状态参考报告', '/reports/demo-report-u10002.docx', 'completed', datetime('now','-2 day'));

INSERT INTO alerts (user_id, type, title, content, severity, is_read, created_at) VALUES
('U-10001', 'risk_upgrade', '风险升级提醒', '测试用户001 综合评分较上次下降，建议复测。', 'risk', 0, datetime('now','-3 hour')),
('U-10002', 'retest', '需要复测', '测试用户002 建议在72小时内完成复测。', 'warning', 0, datetime('now','-6 hour')),
('U-10003', 'new_report', '新报告生成', '示例老人A 新报告已生成。', 'info', 1, datetime('now','-8 hour'));
