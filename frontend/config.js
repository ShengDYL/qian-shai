window.APP_CONFIG = {
  API_BASE_URL: '/api',
  REQUEST_TIMEOUT_MS: 5000
};

window.DEMO_ACCOUNTS = [
  {
    account: 'superadmin',
    name: '系统管理员',
    password: 'Admin@123',
    role: 'super_admin',
    region: '全国演示区',
    staffName: '系统管理员',
    boundUserId: null
  },
  {
    account: 'orgadmin',
    name: '机构管理员A',
    password: 'Org@12345',
    role: 'org_admin',
    region: '南昌演示区',
    staffName: '机构管理员A',
    boundUserId: null
  },
  {
    account: 'staff01',
    name: '服务人员A',
    password: 'Staff@1234',
    role: 'staff',
    region: '南昌演示区',
    staffName: '服务人员A',
    boundUserId: null
  },
  {
    account: 'family01',
    name: '家属账号A',
    password: 'Family@123',
    role: 'family',
    region: '南昌演示区',
    staffName: '服务人员A',
    boundUserId: 'U-10001'
  }
];
