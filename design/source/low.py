exec(open('scene.py').read().split('con=[mat')[0]);tank(0,0,0,orange)
for m in list(cache.values()):
 p=m.node_tree.nodes.get('Principled BSDF');c=p.inputs['Base Color'];
 for link in list(c.links)+list(p.inputs['Normal'].links):m.node_tree.links.remove(link)
 if m==orange:m.name='shell'
 if m==ice:m.name='lens'
 if m==iv:m.name='stripe'
for ob in list(L):
 ob.select_set(True)
 if ob.location.y>.6 and ob.location.z>.83:ob.name='barrel'
for prefix in ['d','barrel']:
 b.ops.object.select_all(action='DESELECT');objs=[ob for ob in L if ob.name.startswith(prefix)];
 for ob in objs:ob.select_set(True)
 b.context.view_layer.objects.active=objs[0];b.ops.object.join();ob=b.context.view_layer.objects.active;ob.name='gun' if prefix=='barrel' else 'body';b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 for n in range(len(ob.material_slots)-1,-1,-1):
  ob.active_material_index=n
  if not any(f.material_index==n for f in ob.data.polygons):b.ops.object.material_slot_remove()
 mod=ob.modifiers.new("lod","DECIMATE");mod.ratio=.19;b.ops.object.modifier_apply(modifier=mod.name)
b.ops.export_scene.gltf(filepath=os.path.abspath('tank.glb'),export_format='GLB',export_texcoords=False,export_cameras=False,export_lights=False)
