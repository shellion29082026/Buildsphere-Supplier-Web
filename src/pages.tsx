import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { add, edit, useMe, useRows, type Rec } from '@buildsphere/data';
import {
  Actions,
  Bar,
  Btn,
  Chip,
  Columns,
  day,
  daysBetween,
  Figs,
  Files,
  Head,
  inDays,
  Input,
  inr,
  KV,
  Mark,
  num,
  Pane,
  Person,
  Scene,
  screenPath,
  Seg,
  short,
  sum,
  Table,
  toast,
  TODAY,
} from '@buildsphere/ui';

export { Notifications as Notices } from '@buildsphere/ui';
export function Home() {
  return (
    <div style={{ background: '#fff', minHeight: '100dvh' }}>
      <header className="row between wrap" style={{ padding: '12px clamp(16px,3vw,40px)' }}>
        <span className="logo">
          <Mark color="#0E5A47" />
          BuildSphere
        </span>
        <span className="row">
          <Link className="btn" to={screenPath('S03')}>
            Log in
          </Link>
          <Link className="btn primary" to={screenPath('S02')}>
            Start selling
          </Link>
        </span>
      </header>
      <div className="split" style={{ gap: 0, background: 'var(--deep)', color: '#fff' }}>
        <div style={{ padding: 'clamp(28px,4vw,56px) clamp(16px,3vw,40px)' }}>
          <h1 style={{ fontSize: 'clamp(32px,4vw,50px)', fontStretch: '116%', lineHeight: 1.06 }}>
            Sell to sites that are building right now
          </h1>
          <p style={{ fontSize: 18, margin: '18px 0 24px', maxWidth: 520 }}>
            Builders send requests with the quantity, delivery site and date. You quote, deliver and get paid against
            the goods receipt.
          </p>
          <Link className="btn" to={screenPath('S02')}>
            Register your business
          </Link>
        </div>
        <div className="scene">
          <Scene v={4}>
            <Person x={120} y={232} s={1} />
            <Person x={160} y={236} s={1} />
          </Scene>
        </div>
      </div>
      <main className="content" style={{ margin: '0 auto' }}>
        <div className="figs">
          {[
            ['1. Register', 'Add your business and confirm your mobile number.'],
            ['2. Send your documents', 'The BuildSphere team checks GST, PAN and bank details.'],
            ['3. Quote', 'See open requests from builders and send your price.'],
            ['4. Deliver and bill', 'Track each load and send the invoice against the goods receipt.'],
          ].map(([a, b]) => (
            <div key={a}>
              <b style={{ fontSize: 16 }}>{a}</b>
              <span className="muted">{b}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
const Closing = ({ d }: { d: string }) => (
  <Chip tone={d <= TODAY ? 'x' : daysBetween(TODAY, d) < 4 ? 'y' : ''}>
    {d <= TODAY ? 'Closes today' : `Closes ${day(d, false)}`}
  </Chip>
);
const useOpen = () => {
  const q = useRows('quotations');
  return useRows('rfqs', { status: 'Open' }).map((r) => ({
    r,
    quoted: q.find((x) => x.rfqId === r._id && x.status !== 'Rejected'),
  }));
};
const RequestTable = () => {
  const l = useOpen();
  if (!l.length) return <p className="pad muted">No open request at the moment. New ones show here.</p>;
  return (
    <Table
      head={['Request', '>Quantity', 'Deliver to', 'Needed by', 'Closes', '']}
      rows={l.map(({ r, quoted }) => [
        <Link className="link" to={screenPath('S15', r._id)}>
          {r.item}
        </Link>,
        `${num(r.qty)} ${r.unit}`,
        r.place,
        day(r.needed, false),
        <Closing d={r.closes} />,
        quoted ? (
          <Chip tone="g">Quoted</Chip>
        ) : (
          <Link className="btn primary" to={screenPath('S16', r._id)}>
            Quote
          </Link>
        ),
      ])}
    />
  );
};
const NotVerified = () => {
  const me = useMe();
  return me.partner?.status === 'Verified' ? null : (
    <p className="note">
      <b>Your business is not verified yet.</b> You can quote after the BuildSphere team has checked your documents.{' '}
      <Link className="link" to={screenPath('S07')}>
        Open documents
      </Link>
    </p>
  );
};
const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : 'None yet');
export function Dashboard() {
  const me = useMe();
  const o = useRows('orders'),
    loads = useRows('dispatches'),
    quotes = useRows('quotations'),
    grns = useRows('grns'),
    reviews = useRows('reviews'),
    e = useRows('earnings').filter((x) => x.status !== 'Paid');
  const open = o.filter((x) => !['Received', 'Declined'].includes(x.status));
  const l = useOpen().filter((x) => !x.quoted && x.r.closes === TODAY).length;
  const won = quotes.filter((x) => x.status === 'Selected').length;
  const onTime = grns.filter((g) => {
    const due = o.find((x) => x._id === g.orderId)?.due;
    return !due || g.date <= due;
  }).length;
  const counted = sum(grns, 'accepted') + sum(grns, 'rejected');
  return (
    <>
      <Head
        title={me.partner?.name ?? 'Your business'}
        sub={l ? `${l} ${l === 1 ? 'request closes' : 'requests close'} today` : 'No request closes today'}
      >
        <Link className="btn" to={screenPath('S09')}>
          Add product
        </Link>
        <Link className="btn primary" to={screenPath('S14')}>
          See requests
        </Link>
      </Head>
      <NotVerified />
      <Figs
        items={[
          ['Orders in progress', open.length, `${short(sum(open, 'amount'))} in value`],
          ['Loads to send', loads.filter((x) => x.status === 'Ready to load').length],
          [
            'Waiting for payment',
            short(sum(e, 'net')),
            `${short(
              sum(
                e.filter((x) => x.due < TODAY),
                'net',
              ),
            )} overdue`,
          ],
          ['Quotes won', `${won} of ${quotes.length}`, share(won, quotes.length)],
        ]}
      />
      <div className="split">
        <div className="col wide">
          <Pane flush title="Requests to answer">
            <RequestTable />
          </Pane>
          <Pane flush title="Next to dispatch">
            <Table
              head={['Order', 'Buyer', 'Material', 'Leaves', 'Vehicle', 'Status']}
              rows={loads
                .filter((x) => x.status !== 'Accepted')
                .map((x) => [x.order, x.buyer, x.load, day(x.leaves, false), x.vehicle, <Chip>{x.status}</Chip>])}
            />
          </Pane>
        </div>
        <Pane title="Your delivery record">
          <KV
            items={[
              ['On time', share(onTime, grns.length)],
              ['Rejected at site', counted ? `${((sum(grns, 'rejected') / counted) * 100).toFixed(1)}%` : 'None yet'],
              [
                'Buyer rating',
                reviews.length ? `${(sum(reviews, 'stars') / reviews.length).toFixed(1)} of 5` : 'None yet',
              ],
            ]}
          />
          <p className="muted" style={{ marginTop: 12 }}>
            Worked out from {grns.length} goods receipts.
          </p>
        </Pane>
      </div>
    </>
  );
}
export const Requests = () => (
  <>
    <Head title="Requests" sub="From buyers in the areas you deliver to" />
    <Pane flush>
      <RequestTable />
    </Pane>
  </>
);
export function Quote() {
  const { id } = useParams();
  const all = useRows('rfqs');
  const r = id ? all.find((x) => x._id === id) : all.find((x) => x.status === 'Open');
  if (!r)
    return (
      <div className="pane empty">
        <b>{id ? 'This request was not found' : 'No open request'}</b>
        <p>Open requests from builders show under Requests.</p>
        <Link className="btn" to={screenPath('S14')}>
          See requests
        </Link>
      </div>
    );
  return <QuoteForm key={r._id} r={r} />;
}
function QuoteForm({ r }: { r: Rec }) {
  const old = useRows('quotations').find((q) => q.rfqId === r._id && q.status !== 'Rejected');
  const listings = useRows('listings'),
    cats = useRows('commissions', { status: 'Active', model: 'Share of sale' });
  const same = listings.find((l) => l.name === r.item) ?? listings.find((l) => r.item.startsWith(l.name.split(',')[0]));
  const guide = same?.price;
  const share_ = cats.find((c) => c.category === same?.category)?.fee ?? 0;
  const nav = useNavigate();
  const [v, set] = useState<Record<string, any>>({
    rate: old?.rate ?? guide ?? '',
    freight: old?.freight ?? 0,
    gst: old?.gst ?? 18,
    arrives: old?.arrives ?? r.needed,
    valid: old?.valid ?? r.needed,
    terms: old?.terms ?? '30 days',
    cert: old?.cert ?? 'Attached',
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const material = (+v.rate || 0) * r.qty,
    net = material + (+v.freight || 0),
    tax = (net * (+v.gst || 0)) / 100,
    total = net + tax,
    fee = (net * share_) / 100;
  const f = (k: string) => ({ value: v[k], error: err[k], onChange: (x: any) => set({ ...v, [k]: x }) });
  const closed = r.status !== 'Open' || r.closes < TODAY || (!!old && old.status !== 'Received');
  const send = async () => {
    const e: Record<string, string> = {};
    if (!(+v.rate > 0)) e.rate = 'Enter a rate above 0';
    if (+v.freight < 0) e.freight = 'Freight cannot be below 0';
    if (!v.arrives) e.arrives = 'Choose a delivery date';
    if (!v.valid || v.valid < TODAY) e.valid = 'Choose a date from today onwards';
    setErr(e);
    if (Object.keys(e).length) return;
    const q = { ...v, rate: +v.rate, freight: +v.freight, gst: +v.gst };
    if (old) await edit('quotations', old._id, q, old.version);
    else await add('quotations', { rfqId: r._id, qty: r.qty, ...q });
    toast(old ? 'Quotation updated' : 'Quotation sent');
    nav(screenPath('S17'));
  };
  return (
    <>
      <Head
        title={`Quote for ${r.item}`}
        sub={`${r.no} from ${r.buyer}. ${closed ? 'This request is closed.' : `Closes ${day(r.closes)}`}`}
      >
        <Btn onClick={() => nav(screenPath('S14'))}>Not now</Btn>
        <Btn kind="primary" disabled={closed} onClick={send}>
          {old ? 'Update quotation' : 'Send quotation'}
        </Btn>
      </Head>
      <NotVerified />
      <div className="split">
        <Pane className="wide" title="Your price">
          <div className="grid">
            <Input label="Quantity" value={`${num(r.qty)} ${r.unit}`} onChange={() => {}} hint="Set by the buyer" />
            <Input label={`Rate per ${r.unit}, ₹`} type="number" {...f('rate')} />
            <Input label="Freight to site, ₹" type="number" {...f('freight')} />
            <Input label="GST, %" type="number" {...f('gst')} />
            <Input
              label="Delivery date"
              type="date"
              {...f('arrives')}
              hint={v.arrives > r.needed ? `After the buyer's need date, ${day(r.needed)}` : undefined}
            />
            <Input label="Quote valid until" type="date" {...f('valid')} />
            <Input label="Payment terms" options={['Advance', '15 days', '30 days', '45 days']} {...f('terms')} />
            <Input label="Test certificate" options={['Attached', 'Not attached']} {...f('cert')} />
          </div>
        </Pane>
        <div className="col">
          <Pane title="What the buyer pays">
            <KV
              items={[
                ['Material', inr(material)],
                ['Freight', inr(+v.freight || 0)],
                ['GST', inr(tax)],
                ['Total', <b style={{ fontSize: 22 }}>{inr(total)}</b>],
              ]}
            />
          </Pane>
          <Pane title="What you receive">
            <KV
              items={[
                [`Marketplace fee, ${share_}% before tax`, inr(-fee)],
                ['You receive', inr(total - fee)],
              ]}
            />
          </Pane>
          <Pane title="Delivery">
            <p>
              <b>{r.place}</b>, needed by {day(r.needed)}
            </p>
            <p>{r.note}</p>
          </Pane>
        </div>
      </div>
    </>
  );
}
export function Verification() {
  const v = useRows('verifications')[0];
  if (!v)
    return (
      <div className="pane empty">
        <b>No verification has started</b>
        <p>Ask BuildSphere support to open one for your business.</p>
      </div>
    );
  const docs = [
    ['GST registration', v.gst],
    ['PAN', v.pan],
    ['Bank account', v.bank],
    ['Address proof', v.address],
    ['Trade licence', v.licence],
  ];
  return (
    <>
      <Head
        title="Verification documents"
        sub="Checked by the BuildSphere team. Add each document below, then wait for the result."
      >
        <Chip>{v.status}</Chip>
      </Head>
      <div className="split">
        <Pane flush className="wide" title="Result of the checks">
          <Table
            head={['Document', 'Result']}
            rows={docs.map(([a, b]) => [<b>{a}</b>, <Chip tone={b === 'Missing' ? 'x' : 'g'}>{b}</Chip>])}
          />
        </Pane>
        <Files e="verifications" id={v._id} title="Your documents" />
      </div>
    </>
  );
}
export function Availability() {
  const l = useRows('listings');
  const change = (x: Rec, v: object) =>
    edit('listings', x._id, v).then(
      () => toast('Saved'),
      (e: Error) => toast(e.message, true),
    );
  return (
    <>
      <Head title="Availability" sub="Keep this current so buyers do not ask for stock you do not have" />
      <div className="pane">
        {l.map((x) => (
          <div
            key={x._id}
            className="row between wrap"
            style={{ padding: '13px 16px', borderBottom: '1px solid #dfe5e3' }}
          >
            <div style={{ flex: '1 1 240px' }}>
              <Link className="link" to={screenPath('S11', x._id)}>
                {x.name}
              </Link>
              <div className="small muted">
                {inr(x.price)} per {x.unit}
              </div>
            </div>
            <label className="row">
              <span className="small muted">Delivery days</span>
              <input
                className="input"
                style={{ width: 76 }}
                type="number"
                min={0}
                defaultValue={x.lead}
                key={x.lead}
                onBlur={(e) => +e.target.value !== x.lead && change(x, { lead: +e.target.value })}
              />
            </label>
            <Seg
              label={x.name}
              value={x.stock}
              options={['In stock', 'On order', 'Out of stock']}
              onChange={(v) => change(x, { stock: v })}
            />
          </div>
        ))}
      </div>
    </>
  );
}
export function Tracking() {
  const l = useRows('dispatches');
  const [on, set] = useState('');
  const x = l.find((y) => y._id === on) ?? l.find((y) => y.status === 'On the way') ?? l[0];
  if (!x)
    return (
      <>
        <Head title="Delivery tracking" />
        <div className="pane empty">
          <b>No loads yet</b>
          <p>Add a load on the dispatch board.</p>
        </div>
      </>
    );
  const longest = Math.max(x.left, ...l.map((y) => y.left), 1);
  const at = ['Ready to load', 'On the way', 'Delivered', 'Accepted'].indexOf(x.status);
  return (
    <>
      <Head title="Delivery tracking" sub="The distance is the one you entered. Live position needs a maps service." />
      <div className="split">
        <Pane title="Loads">
          {l.map((y) => (
            <div key={y._id} className="kv">
              <button className="link" onClick={() => set(y._id)}>
                {y.no}, {y.load}
              </button>
              <Chip>{y.status}</Chip>
            </div>
          ))}
        </Pane>
        <Pane className="wide" title={`${x.no} to ${x.buyer}`} actions={<Actions e="dispatches" r={x} />}>
          <div className="steps">
            {['Ready to load', 'On the way', 'Delivered', 'Accepted'].map((s, i) => (
              <div key={s} className={i < at || at === 3 ? 'done' : i === at ? 'now' : ''}>
                <b>{s}</b>
              </div>
            ))}
          </div>
          <div style={{ margin: '16px 0' }}>
            <Bar value={at === 0 ? 0 : at > 1 ? 100 : 100 - (x.left / longest) * 100} />
          </div>
          <KV
            items={[
              ['Vehicle', x.vehicle],
              ['Driver', x.driver],
              ['Left', day(x.leaves)],
              ['Expected', x.eta],
              ['Distance left', at > 1 ? 'Arrived' : `${x.left} km`],
            ]}
          />
        </Pane>
      </div>
    </>
  );
}
export function Earnings() {
  const e = useRows('earnings');
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth() - 5 + i, 1).toLocaleDateString('en-CA').slice(0, 7),
  );
  return (
    <>
      <Head title="Sales and earnings" />
      <Figs
        items={[
          ['Sales', short(sum(e, 'sale'))],
          ['Marketplace fees', short(sum(e, 'fee'))],
          [
            'Received',
            short(
              sum(
                e.filter((x) => x.status === 'Paid'),
                'net',
              ),
            ),
          ],
          [
            'Still to come',
            short(
              sum(
                e.filter((x) => x.status !== 'Paid'),
                'net',
              ),
            ),
          ],
        ]}
      />
      <Pane title="Sales by month">
        <Columns
          unit="₹ lakh"
          labels={months.map((m) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short' }))}
          series={[
            {
              name: 'Sales',
              color: '#0E5A47',
              values: months.map(
                (m) =>
                  sum(
                    e.filter((x) => x.date.startsWith(m)),
                    'sale',
                  ) / 1e5,
              ),
            },
          ]}
        />
      </Pane>
      <Pane flush title="Payouts">
        <Table
          head={['Invoice', 'Order', 'Buyer', 'Date', '>Sale', '>Fee', '>You receive', 'Due', 'Status']}
          rows={e.map((x) => [
            x.invoice,
            x.order,
            x.buyer,
            day(x.date),
            inr(x.sale),
            inr(x.fee),
            inr(x.net),
            day(x.due),
            <Chip>{x.status}</Chip>,
          ])}
        />
      </Pane>
    </>
  );
}
export function Invoice() {
  const inv = useRows('supplierInvoices'),
    grns = useRows('grns');
  const orders = useRows('orders').filter(
    (o) =>
      ['Delivered', 'Part received', 'Received'].includes(o.status) &&
      !inv.some((i) => i.orderId === o._id && i.status !== 'Returned'),
  );
  const [no, setNo] = useState('');
  const [ref, setRef] = useState('');
  const [err, setErr] = useState('');
  const o = orders.find((x) => x.no === no) ?? orders[0];
  const got = grns.filter((g) => g.orderId === o?._id);
  const qty = sum(got, 'accepted') || o?.qty || 0;
  return (
    <>
      <Head title="Submit invoice" sub="You can bill an order after it is delivered" />
      {o ? (
        <div className="split">
          <Pane className="wide" title="New invoice">
            <div className="grid">
              <Input label="Order" value={o.no} options={orders.map((x) => x.no)} onChange={setNo} />
              <Input label="Your invoice number" value={ref} error={err} onChange={setRef} />
            </div>
            <div style={{ marginTop: 16 }}>
              <Btn
                kind="primary"
                onClick={async () => {
                  if (!ref.trim()) return setErr('Enter your invoice number');
                  if (inv.some((i) => i.no === ref.trim())) return setErr('You already used this number');
                  await add('supplierInvoices', {
                    no: ref.trim(),
                    orderId: o._id,
                    ...(got.length === 1 && { grnId: got[0]._id }),
                    date: TODAY,
                    due: inDays(30),
                    qty,
                    amount: Math.round((o.amount / o.qty) * qty * 100) / 100,
                  });
                  toast('Invoice submitted');
                  setRef('');
                }}
              >
                Submit invoice
              </Btn>
            </div>
          </Pane>
          <Pane title="From the order">
            <KV
              items={[
                ['Buyer', o.buyer],
                ['Material', o.item],
                [got.length ? 'Accepted at site' : 'Ordered', `${num(qty)} ${o.unit}`],
                ['Total with GST', inr((o.amount / o.qty) * qty)],
              ]}
            />
          </Pane>
        </div>
      ) : (
        <div className="pane empty">
          <b>Every delivered order is billed</b>
          <p>Orders show here after delivery.</p>
        </div>
      )}
      <Pane flush title="Submitted invoices">
        <Table
          head={['Invoice', 'Order', 'Buyer', 'Date', '>Amount', 'Status']}
          rows={inv.map((i) => [i.no, i.order, i.buyer, day(i.date), inr(i.amount), <Chip>{i.status}</Chip>])}
        />
      </Pane>
    </>
  );
}
export function Reviews() {
  const r = useRows('reviews');
  const [text, set] = useState<Record<string, string>>({});
  const avg = r.length ? sum(r, 'stars') / r.length : 0;
  return (
    <>
      <Head
        title="Ratings and reviews"
        sub={r.length ? `${avg.toFixed(1)} of 5 from ${r.length} orders` : 'Buyers rate you after an order is received'}
      />
      {r.map((x) => (
        <Pane
          key={x._id}
          title={`${x.buyer}, ${x.order}`}
          actions={
            <b aria-label={`${x.stars} of 5 stars`}>
              {'★'.repeat(x.stars)}
              {'☆'.repeat(5 - x.stars)}
            </b>
          }
        >
          <p>{x.text}</p>
          <p className="small muted">{day(x.date)}</p>
          {x.reply && x.reply !== 'Not replied' ? (
            <p className="note good" style={{ marginTop: 10 }}>
              <b>Your reply: </b>
              {x.reply}
            </p>
          ) : (
            <div className="row" style={{ marginTop: 10 }}>
              <input
                className="input"
                aria-label={`Reply to ${x.buyer}`}
                placeholder="Write a reply"
                value={text[x._id] ?? ''}
                onChange={(e) => set({ ...text, [x._id]: e.target.value })}
              />
              <Btn
                disabled={!text[x._id]?.trim()}
                onClick={() => edit('reviews', x._id, { reply: text[x._id].trim() })}
              >
                Reply
              </Btn>
            </div>
          )}
        </Pane>
      ))}
    </>
  );
}
