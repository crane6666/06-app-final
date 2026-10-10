// 我要纠错 / 提交新店 · 说明页
// 说明：当前无后端收件通道，暂以 mailto 占位；接入后端审核接口后改为站内表单直接提交。
// TODO(部署前)：把下方占位邮箱替换为真实收件邮箱。
const FEEDBACK_EMAIL = 'ysu-guide-feedback@example.com';

function mailto(subject: string, body: string) {
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const REPORT_BODY = `请填写以下信息，我们会尽快核实更新：
【校门 / 建筑 / 楼层】
【店铺名称】
【问题类型】店铺已关门 / 信息有误 / 优惠已失效 / 其他
【具体说明】
【你的联系方式（可选）】`;

const NEW_SHOP_BODY = `请填写以下信息，核实后收录进指南：
【校门 / 大概位置】
【店铺名称】
【品类】吃 / 喝 / 玩 / 乐 / 用
【一句话推荐】
【人均消费（可选）】
【你的联系方式（可选）】`;

/** 纠错与新店提交说明页（/feedback） */
export default function FeedbackView() {
  return (
    <div className="feedback-page">
      <header className="feedback-header">
        <div className="masthead-kicker">一起维护这份指南</div>
        <h1 className="feedback-title">我要纠错 / 提交新店</h1>
        <p className="feedback-sub">校园周边店铺更替快，你的眼睛比数据更准。</p>
      </header>

      <main className="feedback-body">
        <section className="feedback-card">
          <h2>发现信息有误？</h2>
          <p>店铺关门、搬迁、改名，价格或优惠变了——欢迎告诉我们。每条优惠和店铺卡片上都标注了「最近核实」时间，看到警示色的条目优先急需确认。</p>
          <a className="btn-primary feedback-btn" href={mailto('[指南纠错]', REPORT_BODY)}>去纠错</a>
        </section>

        <section className="feedback-card">
          <h2>想推荐新店？</h2>
          <p>食堂新档口、门口新开的小店，只要是你去过、觉得值得推荐的，都可以提交。核实收录后，全燕大都能看到你的推荐。</p>
          <a className="btn-primary feedback-btn" href={mailto('[指南新店]', NEW_SHOP_BODY)}>提交新店</a>
        </section>

        <section className="feedback-card muted">
          <h2>后续计划</h2>
          <p>目前通过邮件收集，由维护同学人工核实后更新数据。后端审核接口已在开发计划中（「我来推荐」会接入同一通道），届时将改为站内表单直接提交、审核通过后公开显示。</p>
        </section>
      </main>

      <footer className="page-footer"><p>燕山大学周边生活指南 · 由同学们共同维护</p></footer>
    </div>
  );
}
