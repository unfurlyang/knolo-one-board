# Where do singles, doubles, triples and bulls score?

One Board uses a fictional flat board. Points are exact integer pixel centres in a 384 by 384 raster, x rightward and y downward. Subtract the active registration centre. Compare the squared distance with the square of each radius. Inner bull includes its outer boundary. Outer bull takes the remaining points through its own boundary. Both coloured annuli include both boundaries. All other points inside the playing radius score the sector once. Outside scores zero.

Each ray in the register starts one sector. The first pair starts the top sector. Read clockwise, including the leading ray and excluding the trailing ray. These fixed integer directions define the seams. They approximate a regular arrangement. Never round the angle to a whole degree.

```json
{"kind":"scorebook","size":384,"inner":[6,50],"outer":[16,25],"treble":[99,107],"double":[162,170],"numbers":[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],"rays":[[-156434,-987688],[156434,-987688],[453990,-891007],[707107,-707107],[891007,-453990],[987688,-156434],[987688,156434],[891007,453990],[707107,707107],[453990,891007],[156434,987688],[-156434,987688],[-453990,891007],[-707107,707107],[-891007,453990],[-987688,156434],[-987688,-156434],[-891007,-453990],[-707107,-707107],[-453990,-891007]]}
```
