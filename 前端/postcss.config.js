export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
    // px → rem：只转换排版与间距类属性，边框/阴影/1px 发丝线保持 px，避免变形
    'postcss-pxtorem': {
      rootValue: 16,
      unitPrecision: 4,
      propList: [
        'font-size', 'line-height',
        'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
        'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
        'gap', 'row-gap', 'column-gap',
      ],
      minPixelValue: 2,
      mediaQuery: false,
    },
  },
}
