"""Private resident derivation: blender -b -P convert.py -- extracted/juese output-dir."""
import bpy, inspect, textwrap, sys, math, statistics, json
from pathlib import Path
from mathutils import Vector
from io_scene_fbx import import_fbx

# Some FBX helper/socket nodes carry a zero-scale bind matrix. Keep the
# node/hierarchy, but synthesize a usable default bone basis for that socket
# alone; all original primary skin weights and animation channels remain.
original=import_fbx.FbxImportHelperNode.build_skeleton
source=textwrap.dedent(inspect.getsource(original))
needle="bone_matrix = parent_matrix @ self.get_bind_matrix().normalized()"
if needle in source:
 source=source.replace(needle,"""local = self.get_bind_matrix().normalized()
    if abs(local.to_3x3().determinant()) < 1e-6:
        print("Normalize zero-scale socket:", self.fbx_name, flush=True)
        local = Matrix.Translation(local.translation)
    bone_matrix = parent_matrix @ local""")
 symbols={}
 exec(compile(source,"resident-fbx-basis","exec"),import_fbx.__dict__,symbols)
 import_fbx.FbxImportHelperNode.build_skeleton=symbols["build_skeleton"]

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)!=2: raise ValueError("Specify extracted juese and output directory.")
src,out=map(lambda x:Path(x).resolve(),args);out.mkdir(parents=True,exist_ok=True)
roles={
 'xiaohua':('Guxiaohua',1.59,[
  ('Hero_Guxiaohua_Face_0','Hero_gxh_Face_weixiao'),('Hero_Guxiaohua_Hair_0','Hero_Guxiaohua_Hair'),('Hero_Guxiaohua_Body_0','Hero_Guxiaohua_Body')]),
 'xiaoyan':('Huangxiaoyan',1.65,[
  ('Hero_Huangxiaoyan_Face_0','Hero_Huangxiaoyan_Face'),('Hero_Huangxiaoyan_hair_0','Hero_Huangxiaoyan_Hair'),('Hero_huangxiaoyan_body_0','Hero_Huangxiaoyan_Body')]),
 'ximen':('Ximen',1.79,[
  ('Hero_ximen_Face_0','Hero_Ximen_Face_Show'),('Hero_ximen_hair_0','Hero_Ximen_Hair'),('Hero_ximen_body_0','Hero_Ximen_Body'),('hua_0','Hero_ximen_hua')]),
 'yeyan':('Yeyan',1.76,[
  ('yy_face01_0','Hero_Yeyan_Face_default'),('yy_hair01_0','Hero_Yeyan_Hair'),('yy_body01_0','Hero_Yeyan_Body')]),
}
def parts_at(objects):
 dg=bpy.context.evaluated_depsgraph_get()
 points=[]
 for o in objects:
  e=o.evaluated_get(dg); mesh=e.to_mesh()
  try: points.append([e.matrix_world@v.co for v in mesh.vertices])
  finally: e.to_mesh_clear()
 return points
def bbox(points):
 return ([min(v[i] for v in points) for i in range(3)],[max(v[i] for v in points) for i in range(3)])
def require(name,o): 
 if not o: raise ValueError(name)
 return o
for slug,(fbx,metres,pairs) in roles.items():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.fbx(filepath=str(src/f'Hero_{fbx}.fbx'),use_anim=True,use_image_search=False,ignore_leaf_bones=False,use_custom_props=False)
 scene=bpy.context.scene
 arm,= [o for o in scene.objects if o.type=='ARMATURE']
 meshes=[require(name,bpy.data.objects.get(name)) for name,_ in pairs]
 for o in list(scene.objects):
  if o.type=='MESH' and o not in meshes:bpy.data.objects.remove(o,do_unlink=True)
 for o,(_,image) in zip(meshes,pairs):
  assert len(o.data.uv_layers) and any(m.type=='ARMATURE' and m.object==arm for m in o.modifiers)
  # Verify the primary resident geometry is actually skinned before replacing
  # the FBX's missing Unity material bindings with its original textures.
  used=sum(any(g.weight>1e-5 for g in v.groups) for v in o.data.vertices)
  assert used>=len(o.data.vertices)*.95,(slug,o.name,used)
  mat=bpy.data.materials.new(image);mat.use_nodes=True;mat.use_backface_culling=False
  nodes=mat.node_tree.nodes; tex=nodes.new('ShaderNodeTexImage')
  tex.image=bpy.data.images.load(str(src/'tex'/f'{image}.png'),check_existing=True)
  shader=nodes.get('Principled BSDF')
  shader.inputs['Roughness'].default_value=.87
  shader.inputs['Metallic'].default_value=0
  mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
  # A small emissive contribution preserves the painted anime highlights
  # when the avatar is lit by warm street lighting.
  mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Emission Color'])
  shader.inputs['Emission Strength'].default_value=.15
  o.data.materials.clear();o.data.materials.append(mat)
  for poly in o.data.polygons:poly.material_index=0
 idle,=[a for a in bpy.data.actions if ('|'+fbx+'_Idle_00_loop|') in a.name]
 idle.name='Idle'
 arm.animation_data_create().action=idle
 for other in list(bpy.data.actions):
  if other!=idle:bpy.data.actions.remove(other)
 a,b=idle.frame_range; i=int(a); j=round(b)
 scene.frame_start=i;scene.frame_end=j;scene.frame_set(i)
 parts=parts_at(meshes);all_mesh=[v for pm in parts for v in pm];low,high=bbox(all_mesh)
 head=next((p for p in arm.pose.bones if p.name.lower().replace('_',' ').split()[-1]=='head'),None); print('HEADS',slug,[p.name for p in arm.pose.bones if 'head' in p.name.lower()],flush=True);head=require('head',head)
 center=arm.matrix_world@head.head
 face_y=statistics.mean(float(v.y) for v in parts[0])
 forward=face_y-center.y
 assert abs(forward)>8e-5,(slug,face_y,center.y)
 root=bpy.data.objects.new(f'Resident_{slug}',None);scene.collection.objects.link(root)
 for o in list(scene.objects):
  if o!=root and o.parent is None:o.parent=root
 scale=metres/(high[2]-low[2])
 assert 2<scale<200,(slug,scale,low,high)
 root.scale=(scale,)*3
 root.rotation_euler.z=math.pi if forward>0 else 0
 bpy.context.view_layer.update()
 low,high=bbox([v for pm in parts_at(meshes) for v in pm])
 root.location.x=-(low[0]+high[0])/2
 root.location.y=-(low[1]+high[1])/2
 root.location.z=-low[2]
 bpy.context.view_layer.update()
 trace=[]
 for fr in range(i,j+1,max(1,(j-i)//12)):
  scene.frame_set(fr)
  lo,hi=bbox([v for pm in parts_at(meshes) for v in pm])
  trace.append([round(x,3) for x in lo+hi])
 assert all(-.14<=v[2]<=.13 and .85*metres <=v[5] <=1.14*metres and max(abs(v[0]),abs(v[3]))<.64 for v in trace),(slug,trace)
 scene.frame_set(i)
 path=out/(slug+".glb")
 bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=90,
  use_selection=False,export_animation_mode='ACTIVE_ACTIONS',export_animations=True,export_optimize_animation_size=True,
  export_force_sampling=True,export_frame_range=True, export_morph=False)
 if not path.is_file():raise AssertionError(path)
 print("RESIDENT",slug,path.stat().st_size,len(arm.data.bones),len(meshes),json.dumps(trace),flush=True)
