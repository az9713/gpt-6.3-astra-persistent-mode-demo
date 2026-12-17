from PIL import Image
import sys
names=sys.argv[1:]
a=Image.new('RGB',(1440,425*((len(names)+1)//2)))
for n,name in enumerate(names):
 i=Image.open('review/'+name+'.jpg')
 i.thumbnail((720,425))
 a.paste(i,(n%2*720,n//2*425))
a.save('review/compare.jpg',quality=94)
