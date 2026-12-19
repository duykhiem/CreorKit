# Dùng nhân vật động vật trong kids_mv

Tám loài hỗ trợ hai kiểu vẽ. Mặc định `"style":"cel"` dùng [các dáng vẽ nguyên con](kids-cels.md) với mắt và miệng thay đổi độc lập. Dùng `"style":"rig"` khi cần điều khiển từng chi hoặc đưa chân tới điểm đích chính xác. Phần còn lại của trang này hướng dẫn kiểu rig.

[Quy trình MV](kids-mv.md) dùng cùng bộ `cast` cho trẻ em, cáo, thỏ và tám loài trong [animals.js](../kit/web/kids/animals.js). Tất cả dùng Three.js, `paint.js` và thư viện canvas đã có trong kit. Mỗi bộ phận vẽ một lần khi dựng sân khấu. Các góc khớp được tính lại từ thời gian tuyệt đối để có thể tua hoặc chia đoạn render.

## Ví dụ mèo chạm một quả bóng

Thêm hai trường sau vào bài có thời lượng ít nhất 2 giây. Tâm bàn chân đặt tại (650, 720). Tâm bàn tay chạm bề mặt bóng ở (805, 655). Nếu bán kính bóng là 65, đặt tâm bóng tại (870, 655).

```json
{
  "cast": {
    "cat": { "kind": "cat", "style": "rig", "fur": "#ffa655", "delay": 0.3 }
  },
  "shots": [{
    "start": 0,
    "actors": {
      "cat": {
        "x": 650, "y": 720, "action": "paw", "target": [805, 655],
        "view": "threeQuarter", "effort": 0, "lookY": 0,
        "keys": [
          { "at": 0.45, "lookX": 1, "lookY": 0.85, "mood": "curious" },
          { "at": 0.65, "effort": 0 },
          { "at": 1.00, "effort": 1 },
          { "at": 1.08, "effort": 1 },
          { "at": 1.40, "effort": 0, "mood": "joy" }
        ]
      }
    }
  }]
}
```

Vẽ đạo cụ trong `scene.js`. Bóng chỉ lăn khi chạm, điểm tiếp xúc và quãng đường đều tính trên sân khấu.

```js
export function build(context) {
  return context.Kids.stage(context, ({root,group,art,brushes}) => {
    const ball=group(root);
    art(ball,100,-70,-70,140,140,c=>{
      const {oval,path}=brushes(c);
      oval(0,0,65,65,'#f58856','#653c32');
      path([[-50,-37],[0,8,50,-37]],null,'#fff5db',12);
    });
    return ({t})=>{
      const u=Math.max(0,Math.min(1,(t-1.08)/.85));
      const distance=300*u*(2-u);
      ball.position.set(870+distance,655,0);
      ball.rotation.z=distance/65;
    };
  });
}
```

## Điều khiển

| Trường | Ý nghĩa |
|---|---|
| `kind` | `duck`, `bird`, `cat`, `pig`, `mouse`, `rooster`, `bee`, `dinosaur`. Đặt màu riêng bằng `fur`, `ink`. `accent` đổi màu mào gà. |
| `x`, `y`, `scale` | Sân khấu 1600 × 900, trục y hướng xuống. Gốc giữa hai chân. Với con bay, y gần đáy hình. Với vịt bơi, vẽ lớp nước phía trước tại khoảng `y - 12 * scale`. |
| `view` | `front`, `threeQuarter`, `profile`. Dùng `facing: -1` hoặc `flip: true` để nhìn trái. Mặc định hướng phải ở góc nghiêng. |
| `action` | `idle`, `sing`, `walk`, `run`, `fly`, `swim`, `paw`, `eat`, `yawn`, `sleep`, `crow`, `hover`, `roar`, `hop`, `dance`, `listen`. Chọn theo giải phẫu từng loài. |
| `effort` | Cường độ từ 0 đến 1 cho `paw`, `eat`, `yawn`, `sleep`, `crow`, `roar`. Đặt giá trị đầu rồi thay đổi trong `keys`. Mặc định theo phách, riêng `sleep` giữ ở 1. Giảm về 0 trước khi đổi sang động tác nghỉ. |
| `target` | `[x,y]` hoặc `{x,y}` cho động tác `paw` ở nhân vật có bàn tay. Bộ giải hai khớp [reachHand](kids-animation.md) giữ chiều dài tay. Chỉ chạm đúng khi điểm đích trong tầm và `effort` đạt 1. Với `performances` có thể dùng `aim` để điều khiển đích theo đường đi. |
| `mood`, `lookX`, `lookY`, `tilt` | Cùng tên biểu cảm với [nhân vật khác](kids-character.md). Hướng mắt từ −1 đến 1 theo trục sân khấu. Góc nghiêng đầu tính bằng radian theo chiều kim đồng hồ cục bộ. |
| `mouth`, `vocal` | Khẩu hình theo `mouthCues` hoặc `mouth`, nếu chưa đặt có thể điều khiển độ mở bằng `vocal` từ 0 đến 1. Động tác ngáp, gáy, gầm vẫn tác động lên hàm. Chớp mắt độc lập với khẩu hình. Dùng `delay` ở cast để lệch pha chớp mắt giữa các vai. |
| `shadow` | Bật hoặc tắt bóng tiếp xúc. Mặc định tắt khi bơi hoặc bay. |

Dáng đứng chuẩn cao xấp xỉ 360 đơn vị. Với zoom máy bằng 1, thử `scale: 0.75` cho khoảng 30% chiều cao khung và `scale: 1` cho khoảng 40%. Khi đổi zoom, chia scale cho zoom để giữ cỡ hình. Kiểm thêm mào, tai, cánh và đuôi theo từng tư thế vì chiều cao chuẩn chỉ là ước lượng.

## Dùng trực tiếp trong callback

`Kids.animal(parent,art,order,{kind:'cat'})` trả về rig có `root`, `head`, `body`, `anchors`, `height`, `pose` và `point`. Chừa khoảng 30 lớp giữa hai nhân vật như trong stage. Khi nhân vật đã khai báo trong cast, lấy bằng `cast.get(id)` để stage tự đặt dáng theo bài.

- `rig.pose(a,t,beat,u,lip,stride)` nhận tư thế, giây tuyệt đối, số phách, tiến độ đi từ 0 tới 1, khẩu hình và quãng đường ngang trên một phách. Trong một cảnh thông thường, stage truyền các giá trị này tự động.
- `rig.point('mouth')` trả về `{x,y}` trong hệ của nhóm cha. Các neo gồm `head`, `crown`, `mouth`, `leftFoot`, `rightFoot`, `leftHand`, `rightHand`, `paw`. Neo `paw` là tâm bàn tay phải trước khi lật. Điểm ở cánh chỉ là đầu mút xương quy ước.
- Các vai động vật dùng `action`, `keys` và `target`. Tránh dùng `clips` hoặc `reaches` của vai người. Cần tự bố trí vật cản, lớp che, đường di chuyển, phản ứng của thức ăn và hiệu ứng nước. Chưa có hệ mô phỏng va chạm tự động. Chân đi quá xa có thể trượt nếu quãng đường lớn hơn tầm bước hoặc chuyển động máy và đường đi khác nhịp.

Chạy `node --test kit/test/animals.test.mjs` để kiểm tra góc mặt, tua ngược, điểm chạm, chớp mắt, khẩu hình, chân trụ và tích hợp với stage.
