import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../app/providers.dart';
import '../app/shell.dart';
import '../catalog/domain.dart' as domain;
import '../localization/generated/app_localizations.dart';

class DataView extends ConsumerWidget{
  const DataView(this.section,this.builder,{super.key});
  final String section;
  final Widget Function(List<domain.Record>) builder;
  @override Widget build(BuildContext c,WidgetRef ref){
    final l=AppLocalizations.of(c), p=content(section);
    return ref.watch(p).when(skipLoadingOnReload:false,data:(d)=>Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.stretch,children:[if(d.cached)Text(l.offline),if(d.rows.isEmpty)Text(section=='blinds'?l.blindsEmpty:l.empty) else builder(d.rows)]),loading:()=>const Center(child:CircularProgressIndicator.adaptive()),error:(e,s)=>Column(children:[Text(e is domain.Unavailable?l.missing:l.error),TextButton(onPressed:()=>ref.invalidate(p),child:Text(l.retry))]));
  }
}
class Heading extends StatelessWidget{
  const Heading(this.title,{super.key});final String title;
  @override Widget build(BuildContext c)=>Padding(padding:const EdgeInsets.symmetric(vertical:16),child:Text(title,style:const TextStyle(fontFamily:'Cormorant',fontSize:34,height:1.08)));
}
class Photo extends StatelessWidget{
  const Photo(this.source,this.label,{super.key,this.full=false});
  final String source,label;final bool full;
  @override Widget build(BuildContext c){
    final url=mediaUrl(source);
    const fail=Center(child:Icon(Icons.image_not_supported_outlined));
    if(url==null)return fail;
    return Semantics(image:true,label:label,child:CachedNetworkImage(imageUrl:url,fit:full?BoxFit.contain:BoxFit.cover,memCacheWidth:(MediaQuery.sizeOf(c).width*MediaQuery.devicePixelRatioOf(c)*(full?2:1)).round().clamp(128,2400),errorWidget:(_,u,e)=>fail));
  }
}
void viewPhotos(BuildContext c,List<String> photos,String title,{int index=0}){
  if(photos.isEmpty)return;
  Navigator.of(c).push(MaterialPageRoute<void>(builder:(_)=>PhotoViewer(photos:photos,title:title,index:index)));
}
class PhotoViewer extends StatefulWidget{
  const PhotoViewer({super.key,required this.photos,required this.title,required this.index});
  final List<String> photos;final String title;final int index;
  @override State<PhotoViewer> createState()=>_PhotoState();
}
class _PhotoState extends State<PhotoViewer>{
  late int current=widget.index;late final controller=PageController(initialPage:current);
  @override void dispose(){controller.dispose();super.dispose();}
  @override Widget build(BuildContext c){final l=AppLocalizations.of(c);return Scaffold(appBar:AppBar(title:Text('${current+1} / ${widget.photos.length}'),actions:[IconButton(tooltip:l.previous,onPressed:current>0?()=>controller.jumpToPage(current-1):null,icon:const Icon(Icons.chevron_left)),IconButton(tooltip:l.next,onPressed:current+1<widget.photos.length?()=>controller.jumpToPage(current+1):null,icon:const Icon(Icons.chevron_right))]),body:SafeArea(child:PageView.builder(controller:controller,onPageChanged:(i)=>setState(()=>current=i),itemCount:widget.photos.length,itemBuilder:(_,i)=>InteractiveViewer(maxScale:5,child:Photo(widget.photos[i],widget.title,full:true)))));}
}
void openRecord(BuildContext c,domain.Record r){
  final kind=r.text('kind');
  if((kind=='curtain'||kind=='interior')&&r.slug.isNotEmpty){c.push('/${kind=='curtain'?'curtains':'interiors'}/${Uri.encodeComponent(r.slug)}');}else{viewPhotos(c,r.photos,r.text('title'));}
}
class Tile extends StatelessWidget{
  const Tile(this.r,{super.key,this.open});final domain.Record r;final VoidCallback? open;
  @override Widget build(BuildContext c)=>Semantics(button:true,child:InkWell(onTap:open??()=>openRecord(c,r),child:Padding(padding:const EdgeInsets.only(bottom:18),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[AspectRatio(aspectRatio:r.text('kind')=='curtain' ? 0.8 : 1.6,child:Photo(r.text('image'),r.text('title'))),Text(r.text('title'),style:const TextStyle(fontFamily:'Cormorant',fontSize:25)),if(r.featured)Text(AppLocalizations.of(c).featured),if(r.text('kind')=='blind')Text(r.text('description'))]))));
}
class HomePage extends ConsumerWidget{
  const HomePage({super.key});
  @override Widget build(BuildContext c,WidgetRef ref){
    final l=AppLocalizations.of(c);
    return Frame(child:RefreshIndicator(onRefresh:()async{ref.invalidate(content);try{await ref.read(content('settings').future);}catch(_){/* DataView renders the error. */}},child:ListView(key:const PageStorageKey('home'),children:[
      Stack(alignment:Alignment.center,children:[SizedBox(height:MediaQuery.sizeOf(c).height*.8,width:double.infinity,child:Image.asset('assets/hero.jpg',fit:BoxFit.cover)),Positioned.fill(child:DecoratedBox(decoration:BoxDecoration(gradient:LinearGradient(begin:Alignment.topCenter,end:Alignment.bottomCenter,colors:[Colors.black38,Colors.black12,Colors.black54])))),Column(mainAxisSize:MainAxisSize.min,children:[const Text('KASHMIR',style:TextStyle(color:Colors.white,fontSize:58,fontFamily:'Cormorant',letterSpacing:4)),Text(l.heroTitle,style:const TextStyle(color:Colors.white,fontFamily:'Cormorant',fontSize:26))])]),
      Padding(padding:const EdgeInsets.all(20),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
        DataView('settings',(s)=>Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Heading(l.salonLabel),Text(s.first.text('hero'))])),
        for(final e in {'curtains':l.curtains,'interiors':l.interiors,'blinds':l.blinds}.entries)...[ListTile(contentPadding:EdgeInsets.zero,title:Heading(e.value),trailing:const Icon(Icons.arrow_forward),onTap:()=>c.push(e.key=='curtains'?'/collections':'/${e.key}')),DataView(e.key,(rows)=>Tile(rows.first))],
        DataView('statistics',(s)=>Wrap(spacing:20,children:[for(final r in s)Text('${r.text("value")}  ${r.text("title")}')])),
        DataView('settings',(s)=>Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Heading(s.first.text('about')),Text(s.first.text('story'))])),
        Heading(l.process),for(final step in [(l.step1Title,l.step1Description),(l.step2Title,l.step2Description),(l.step3Title,l.step3Description),(l.step4Title,l.step4Description),(l.step5Title,l.step5Description)])ListTile(contentPadding:EdgeInsets.zero,title:Text(step.$1),subtitle:Text(step.$2)),
        Heading(l.faq),DataView('faq',(s)=>Column(children:[for(final r in s)ExpansionTile(title:Text(r.text('title')),children:[Text(r.text('description'))])])),
        TextButton(onPressed:()=>c.push('/showroom'),child:Text(l.showroom)),FilledButton(onPressed:()=>c.push('/contact'),child:Text(l.contact)),
      ]))])));
  }
}
class CataloguePage extends ConsumerStatefulWidget{
  const CataloguePage({super.key,required this.section});final String section;
  @override ConsumerState<CataloguePage> createState()=>_CatalogueState();
}
class _CatalogueState extends ConsumerState<CataloguePage>{
  String? filter;
  @override Widget build(BuildContext c){
    final l=AppLocalizations.of(c),key=widget.section,source=['favorites','collections'].contains(key)?'curtains':key,p=content(source);
    final saved=ref.watch(favorites),asyncFeed=ref.watch(p);
    return Frame(child:asyncFeed.when(loading:()=>const Center(child:CircularProgressIndicator.adaptive()),error:(e,s)=>Center(child:TextButton(onPressed:()=>ref.invalidate(p),child:Text('${l.error} · ${l.retry}'))),data:(feed){
      final records=feed.rows.where((r)=>key!='favorites'||saved.contains(r.id)).toList();
      final categories=records.map((r)=>r.text('category')).where((s)=>s.isNotEmpty).toSet();
      final active=categories.contains(filter)?filter:null;
      final visible=records.where((r)=>active==null||r.text('category')==active).toList();
      String category(String s)=>key!='gallery'?s:({'interior':l.interiors,'curtain':l.curtains,'project':l.projects}[s]??s);
      return RefreshIndicator(onRefresh:()async{try{ref.invalidate(p);await ref.read(p.future);}catch(_){/* AsyncValue renders the error. */}},child:ListView.builder(key:PageStorageKey(key),physics:const AlwaysScrollableScrollPhysics(),padding:const EdgeInsets.all(20),itemCount:visible.length+1,itemBuilder:(_,i){
        if(i>0){final r=visible[i-1];return Tile(r,open:key=='gallery'?()=>viewPhotos(c,visible.map((v)=>v.text('image')).toList(),r.text('title'),index:i-1):null);}
        return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Heading({'collections':l.curtains,'interiors':l.interiors,'favorites':l.saved,'blinds':l.blinds,'gallery':l.gallery}[key]!),if(feed.cached)Text(l.offline),if(categories.isNotEmpty)Wrap(spacing:8,children:[for(final f in [null,...categories])ChoiceChip(label:Text(f==null?l.all:category(f)),selected:f==active,onSelected:(_)=>setState(()=>filter=f))]),if(visible.isEmpty)Text(key=='blinds'?l.blindsEmpty:l.empty)]);
      }));
    }));
  }
}
class DetailPage extends ConsumerWidget{
  const DetailPage({super.key,required this.section, required this.slug});final String section,slug;
  @override Widget build(BuildContext c,WidgetRef ref){
    final l=AppLocalizations.of(c),saved=ref.watch(favorites);
    return Frame(child:ListView(padding:const EdgeInsets.all(20),children:[DataView('$section/${Uri.encodeComponent(slug)}',(rows){
      final r=rows.single,title=r.text('title');
      return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[if(r.photos.isNotEmpty)GestureDetector(onTap:()=>viewPhotos(c,r.photos,title),child:AspectRatio(aspectRatio:section=='curtains' ? 0.8 : 1.6,child:Photo(r.photos.first,title))),if(r.photos.length>1)Text('1 / ${r.photos.length}'),Heading(title),Text(r.text('description')),for(final k in ['category','location','material','color','room','style'])if(r.text(k).isNotEmpty)Text(r.text(k)),
        Wrap(spacing:8,children:[if(section=='curtains')TextButton.icon(onPressed:(){final next={...saved};if(!next.add(r.id))next.remove(r.id);ref.read(favorites.notifier).state=next;ref.read(preferences).setStringList('saved',next.toList());},icon:Icon(saved.contains(r.id)?Icons.favorite:Icons.favorite_border),label:Text(saved.contains(r.id)?l.remove:l.save)),TextButton.icon(onPressed:()=>Share.share('$title\n$website/$section/${Uri.encodeComponent(r.slug)}'),icon:const Icon(Icons.ios_share),label:Text(l.share))]),FilledButton(onPressed:()=>c.push('/contact'),child:Text(l.contact)),
        if(section=='curtains')DataView('curtains',(all){final other=all.where((x)=>x.id!=r.id);final same=other.where((x)=>x.text('category')==r.text('category') && r.text('category').isNotEmpty);return Column(children:[if(other.isNotEmpty)Heading(l.related),for(final x in (same.isEmpty?other:same).take(4))ListTile(title:Text(x.text('title')),onTap:()=>openRecord(c,x))]);}),
      ]);
    })]));
  }
}
class ShowroomPage extends StatelessWidget{
  const ShowroomPage({super.key});
  @override Widget build(BuildContext c){
    final l=AppLocalizations.of(c);
    return Frame(child:ListView(padding:const EdgeInsets.all(20),children:[Heading(l.showroom),DataView('settings',(rows){final r=rows.single;return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[Text(r.text('address')),Text(r.text('hours')),for(final e in {'telephone':r.text('phone'),'telegram':'Telegram','instagram':'Instagram','map':l.map}.entries)if(r.text(e.key).isNotEmpty)TextButton(onPressed:()async{final u=Uri.tryParse(r.text(e.key));if(u!=null&&u.userInfo.isEmpty&&(u.scheme=='https'&&u.host.isNotEmpty||e.key=='telephone'&&u.scheme=='tel'&&RegExp(r'^\+?\d+$').hasMatch(u.path))){await launchUrl(u,mode:LaunchMode.externalApplication);}},child:Text(e.value)),FilledButton(onPressed:()=>c.push('/contact'),child:Text(l.contact))]);})]));
  }
}
class ContactPage extends ConsumerStatefulWidget{
  const ContactPage({super.key});@override ConsumerState<ContactPage> createState()=>_ContactState();
}
class _ContactState extends ConsumerState<ContactPage>{
  final name=TextEditingController(),phone=TextEditingController(),msg=TextEditingController();bool busy=false;String state='';
  @override void dispose(){name.dispose();phone.dispose();msg.dispose();super.dispose();}
  Future<void> send()async{
    if(busy)return;
    final n=name.text.trim(),p=phone.text.trim(),m=msg.text.trim();
    if(n.isEmpty||n.length>160||m.isEmpty||m.length>4000||p.length>60){setState(()=>state='invalid');return;}
    setState((){busy=true;state='';});
    try{await ref.read(catalog).inquire(n,p,m);if(!mounted)return;name.clear();phone.clear();msg.clear();setState(()=>state='accepted');}catch(_){if(mounted)setState(()=>state='uncertain');}finally{if(mounted)setState(()=>busy=false);}
  }
  @override Widget build(BuildContext c){final l=AppLocalizations.of(c);return Frame(child:ListView(padding:const EdgeInsets.all(20),children:[Heading(l.contact),TextField(controller:name,enabled:!busy,decoration:InputDecoration(labelText:l.name)),TextField(controller:phone,enabled:!busy,keyboardType:TextInputType.phone,decoration:InputDecoration(labelText:l.phone)),TextField(controller:msg,enabled:!busy,maxLines:4,decoration:InputDecoration(labelText:l.message)),FilledButton(onPressed:busy?null:send,child:Text(l.submit)),Semantics(liveRegion:true,child:Text({'invalid':l.invalid,'accepted':l.accepted,'uncertain':l.uncertain}[state]??''))]));}
}