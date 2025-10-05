# Infinite Carousel

An infinitely looping carousel with two layout modes (`center`, `right-peek`).

### Key Features
- Smooth looping with cloned slides
- Drag and touch support
- Responsive width recalculation
- Customizable peek layout
- Configurable dots and animation speed

### Layout Modes
| Mode | Description |
|------|--------------|
| `center` | Balanced layout, main slide centered with visible peeks on both sides |
| `right-peek` | Main slide flush-left, only right-side slides visible |

### Initialization Example
```js
new InfiniteCarousel(document.getElementById("carousel"), {
  mainRatio: 0.8,
  gapPx: 16,
  transitionMs: 500,
  layoutMode: "right-peek",
});
