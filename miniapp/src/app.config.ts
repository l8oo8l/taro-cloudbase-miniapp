export default {
  pages: [
    'pages/home/index',
    'pages/mine/index',
    'pages/login/index',
    'pages/admin/index',
    'pages/rider/index'
  ],
  window: {
    backgroundTextStyle: 'dark',
    navigationBarBackgroundColor: '#1F5A8C',
    navigationBarTitleText: 'Starter',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#667085',
    selectedColor: '#1F5A8C',
    backgroundColor: '#FFFFFF',
    borderStyle: 'white',
    list: [
      { pagePath: 'pages/home/index', text: '首页' },
      { pagePath: 'pages/mine/index', text: '我的' }
    ]
  }
}
