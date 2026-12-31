from PIL import Image
import sys
k=sys.argv[1]; ids=sys.argv[2].split(','); w=900
o=Image.new('RGB',(2*w,((len(ids)+1)//2)*w),(10,11,14))
for i,n in enumerate(ids):
    im=Image.open(f'out/{k}-{n}.png').convert('RGB'); im.thumbnail((w-6,w-6),Image.LANCZOS); o.paste(im,(i%2*w,i//2*w))
o.save('out/four.png')
