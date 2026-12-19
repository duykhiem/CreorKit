# Character Engine cho hoạt hình thiếu nhi

Đọc [cách làm MV](kids-mv.md) trước. Trong mỗi dự án, giữ thiết kế cố định trong `cast` của `song.json`. Đặt tư thế, góc nhìn và biểu cảm theo từng cảnh trong `shots[].actors`. Hình nhân vật vẽ bằng mã gốc, không lấy tệp của video tham khảo. Tên kênh chỉ hiện ở watermark.

## Ví dụ một vai

Đoạn dưới là phần ghép vào song.json. Thêm tên kênh đã xác nhận, thời lượng hoặc tệp nhạc cùng mốc phách như hướng dẫn MV. Ví dụ cần cảnh dài hơn hai giây.

```json
{
  "cast": {
    "na": {
      "kind": "child",
      "hairstyle": "bob",
      "hair": "#523036",
      "outfit": "overalls",
      "shirt": "#ef9748",
      "denim": "#456da1",
      "accessory": "bow",
      "accent": "#ef7671"
    }
  },
  "shots": [{
    "start": 0,
    "actors": {
      "na": {
        "x": 760, "y": 720,
        "action": "idle", "view": "front",
        "keys": [
          {"at": 0.5, "lookX": 1, "mood": "curious"},
          {"at": 0.7, "view": "threeQuarter"},
          {"at": 1, "view": "profile", "lookX": 0},
          {"at": 2, "view": "threeQuarter", "action": "wave", "mood": "wink"}
        ]
      }
    }
  }]
}
```

Chuyển hướng mắt trước rồi mới đổi hình mặt để người xem biết nhân vật đang nhìn gì. Góc `profile` nhìn sang phải. Đặt `flip: true` trong vai của cảnh để nhìn sang trái. Nếu muốn nhân vật quay từ trái sang phải trong cùng bối cảnh, dùng hai cảnh liên tiếp cùng góc máy và đặt lại flip.

| Thuộc tính | Lựa chọn |
|---|---|
| kind | child, rabbit, fox |
| view | front, threeQuarter, profile. Đặt mặc định ở cast hoặc ghi đè theo cảnh và từng mốc keys. |
| hairstyle | buns, bob, short. Chỉ áp dụng cho child. |
| outfit | plain, stripes, overalls |
| accessory | none, bow, glasses, cap. Chọn một cho mỗi vai. |
| Màu | skin hoặc fur, ink, hair, shirt, accent (nơ, sọc, nút), denim (yếm). Dùng mã màu HEX. |
| mood | smile, joy, surprise, worried, sleep, wink, curious, determined |

Ở góc nghiêng, hình vẽ đổi đường bao trán, sống mũi, mặt và tóc. Mắt xa bị che, vai, tai, miệng chuyển vị trí. Bộ khớp dùng ba góc rời. Cảnh quay vòng 360 độ hoặc nhìn từ sau cần vẽ thêm. Ở góc nghiêng nên kiểm tra tay xa khi nhân vật cầm vật vì thân có thể che khuất cánh tay.

## Neo đạo cụ

Trong callback `context.Kids.stage` của [scene.js](../examples/kids-mv/scene.js), lấy vai bằng `cast.get('na')`. Các neo `leftHand`, `rightHand`, `leftFoot`, `rightFoot`, `mouth`, `crown` là nhóm Three.js tại tâm lòng bàn tay, điểm chạm đất, miệng và đỉnh đầu. Trái và phải theo hình trước flip. Khi đổi view, neo miệng tự đi theo mặt.

```js
export function build(context) {
  return context.Kids.stage(context, ({art, cast, brushes}) => {
    const hand = cast.get('na').anchors.rightHand;
    const ball = art(hand, 400, -34, -34, 68, 68, c => {
      const {oval} = brushes(c);
      oval(0, 0, 31, 31, '#f6ad49', '#693e25');
      oval(-9, -11, 7, 5, '#fff8ce');
    });
    return ({shot}) => {
      ball.visible = shot.name === 'Nhận bóng';
    };
  });
}
```

Muốn thấy bóng, đặt `name` của cảnh là `Nhận bóng`. Lớp 400 vẽ bóng trước người. Khi cần bóng nằm sau tay, chọn lớp nằm giữa thân và cẳng tay. Để đọc điểm trong hệ tọa độ sân khấu, dùng `root.worldToLocal(hand.getWorldPosition(new THREE.Vector3()))`. Không cộng dồn phép xoay giữa các khung.

## Quyết định kỹ thuật

Mã [cast.js](../kit/web/kids/cast.js) dùng [Group](https://threejs.org/docs/pages/Group.html) và cây [Object3D](https://threejs.org/docs/pages/Object3D.html) của [Three.js, MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) để các điểm neo theo chuyển động của cha. [character-views.js](../kit/web/kids/character-views.js) tách hình vẽ khỏi bố trí khớp. Cách đổi hình theo từng vị trí trên bộ xương cũng có trong [Slot của DragonBonesJS](https://github.com/DragonBones/DragonBonesJS/blob/master/DragonBones/src/dragonBones/armature/Slot.ts). Kit tự vẽ các lớp bằng bộ [paint.js](../kit/web/kids/paint.js) hiện hữu. Không cần cài thêm runtime hay tải mô hình bên ngoài.

Từ gốc repo chạy `node --test kid_mv/kit/test/character.test.mjs kid_mv/kit/test/kids.test.mjs`. Khi sửa góc mặt, kiểm tra thêm cận cảnh ba góc, cả hai hướng, ảnh khi mắt nhắm và lúc tương tác với đạo cụ.
