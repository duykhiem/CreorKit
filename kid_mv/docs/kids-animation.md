# Chuyển động theo nhạc và tương tác với đạo cụ

Trong [kid_mv](kids-mv.md), chọn `action` làm động tác nền của cả nhân vật. Thêm `clips` để nối cử chỉ thân trên theo nhạc, rồi dùng `reaches` khi một bàn tay cần chạm một vật cụ thể. Giữ chuyển động đơn giản ở cảnh đã có nhiều chữ hoặc nhiều vai.

## Thử ngay trong một cảnh

Ví dụ sau dùng một vai `may` đã khai báo trong `cast`. Đặt phần tử này vào `shots` trong song.json, với thời lượng cảnh ít nhất 4 giây. Tất cả các mốc dưới đây tính bằng giây **từ đầu cảnh**, kể cả khi cảnh bắt đầu giữa bài. Một điểm đích chỉ có tọa độ. Mã ở phần tiếp theo vẽ chiếc chuông tại điểm đó.

```json
{
  "start": 0,
  "set": "veranda",
  "targets": {
    "bell": [
      {"at": 0, "x": 920, "y": 540},
      {"at": 1, "x": 925, "y": 520},
      {"at": 1.5, "x": 915, "y": 530}
    ]
  },
  "actors": {
    "may": {
      "x": 800, "y": 710, "action": "idle", "lookX": 1,
      "clips": [
        {"name": "nod", "start": 0, "end": 1.8},
        {"name": "sway", "start": 1.5, "end": 3.2, "rate": 0.5},
        {"name": "cheer", "start": 2.9, "end": 4}
      ],
      "reaches": [
        {"hand": "right", "target": "bell", "start": 0.7, "end": 1.55, "fade": 0.25}
      ]
    }
  }
}
```

Từ 0,7 đến 0,95 giây tay đưa ra, giữ chuông từ 0,95 đến 1,30 giây rồi buông. Nên kiểm ba mốc này trước khi ghép cử chỉ với câu hát. Khoảng 1,5–1,8 giây chuyển từ gật đầu sang đung đưa. Hai bàn chân giữ nguyên tiếp xúc với mặt sàn.

## Vẽ đạo cụ theo đúng quỹ đạo

Trong bản sao scene.js của bài, dùng `targetAt` để lấy cùng tọa độ mà động tác dùng. Ví dụ này dùng thời gian liên tục của cảnh. Bỏ `poseFps` khi cần điểm tiếp xúc khớp mỗi khung.

```js
export function build(context) {
  const {Kids} = context;
  return Kids.stage(context, ({root, group, art, brushes}) => {
    const bell = group(root);
    art(bell, 10, -40, -18, 80, 100, c => {
      const {oval, path} = brushes(c);
      oval(0, 0, 10, 12, '#f4d18b', '#694525');
      oval(0, 61, 10, 9, '#de702b', '#694525');
      path([[-32,55],[-17,48,-28,11,0,9],[28,11,17,48,32,55],[]],
           '#ffca4e', '#694525');
    });
    return ({shot, t}) => {
      bell.visible = !!shot.targets?.bell;
      if (!bell.visible) return;
      const [x,y] = Kids.targetAt(shot, 'bell', t-shot.start);
      bell.position.set(x,y,0);
    };
  });
}
```

Để đạo cụ đi theo tay hoàn toàn, gắn nhóm hình vào `cast.get('may').arms[1].elbow` tại `(0,42)` hoặc điểm neo bàn tay do rig cung cấp. Khi đó bỏ điều khiển đích, dùng cử chỉ để lắc đạo cụ.

## Thư viện cử chỉ

| Tên | Hành động |
|---|---|
| nod | Gật theo phách. |
| bow | Cúi chào một lần, giữ giữa đoạn rồi đứng thẳng. |
| sway | Nghiêng thân, đầu đáp lại trễ nhẹ. |
| cheer | Giơ hai tay, nhún theo nhịp. |
| peekaboo | Giơ hai tay gần má rồi mở ra. |
| flutter | Đưa hai tay như vỗ cánh. |
| row | Hai tay quạt theo vòng như chèo thuyền. |
| wave | Vẫy tay phải, giữ tay trái ở động tác nền. |
| clap | Hai bàn tay chạm nhau trên phách ở tư thế chính diện mặc định. |
| drum | Hai tay luân phiên gõ. Đặt thêm điểm đích nếu cần chạm chính xác mặt trống. |

- `clips` sắp theo thứ tự tăng của cả `start` và `end`. Cho hai đoạn chồng nhau để chuyển trực tiếp giữa hai dáng. Nếu có khoảng trống, nhân vật trở lại động tác nền. Tối đa hai đoạn cùng lúc.
- `rate` là số chu kỳ trên một phách, mặc định 1. `phase` dịch theo chu kỳ, có thể đặt 0,5 cho bạn diễn. `bow` chạy một lần theo thời lượng đoạn. `weight` từ 0 đến 1, mặc định 1. `fade` tính bằng giây ở mỗi đầu, mặc định 0,16 hoặc nửa thời lượng nếu đoạn ngắn hơn. Phần giao nhau dùng toàn khoảng giao để chuyển.
- Góc tay đã đặt trong `keys` được giữ khi trộn cử chỉ. `reaches` tác động cuối cùng, ưu tiên đưa tay tới đích. Dùng `left` hoặc `right` theo hình trước khi lật nhân vật. Các đoạn của cùng bàn tay phải có thứ tự và không chồng nhau.
- `target` nhận tên trong `shot.targets`, cặp tọa độ `[x,y]` hoặc dãy `{at,x,y}` theo thời gian tăng dần. Vật đi theo đường thẳng giữa hai mốc và giữ vị trí ở hai đầu. Mọi tọa độ trên sân khấu 1600×900, trục y hướng xuống. `bend` là −1 hoặc 1 để chọn hướng gập khuỷu. `fade` và `weight` dùng như clips. Chỉ chạm đúng khi trọng số đã lên 1 và vật trong tầm với.
- `Kids.reachHand(rig,'right',[x,y],{bend:-1,weight:1})` dùng trong callback cho đạo cụ tự viết. Hàm trả về khả năng với tới theo chiều dài hai đoạn xương. Ngoài tầm, tay dừng tại điểm gần nhất và không kéo dài. Hàm không tự xử lý va chạm, bước chân, giới hạn gập tự nhiên hay dịch vai. Kiểm lại bằng ảnh cận.

## Cơ sở kỹ thuật và kiểm thử

[animation.js](../kit/web/kids/animation.js) dùng Three.js ([MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE)) có sẵn trong kit. [MathUtils.smootherstep](https://threejs.org/docs/pages/MathUtils.html) làm mềm hai đầu chuyển động. [LinearInterpolant](https://threejs.org/docs/pages/LinearInterpolant.html) lấy tọa độ theo thời điểm. [Object3D](https://threejs.org/docs/pages/Object3D.html) đổi từ sân khấu sang hệ tọa độ ở vai, kể cả khi nhân vật bị lật hay thay đổi tỉ lệ.

Đã đối chiếu [AnimationAction](https://threejs.org/docs/pages/AnimationAction.html) và [CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html). Các cử chỉ của kit nhận trọng số theo thời gian tuyệt đối, thuận tiện khi dựng rời từng khung. CCDIKSolver thiết kế cho SkinnedMesh. Nhân vật trong kit là các nhóm hình với hai khớp tay phẳng, nên bộ giải dùng định luật cos để tính trực tiếp hai góc. Không cần cài thêm gói.

Chạy `node --test kid_mv/kit/test/animation.test.mjs` từ gốc repo. Bài kiểm tra dùng khớp thật của nhân vật, đo vị trí bàn tay ở các mốc xáo trộn, kiểm chuyển động nối, các mục sai và giới hạn tầm với. Bài kiểm tra không đánh giá chất lượng mỹ thuật.
