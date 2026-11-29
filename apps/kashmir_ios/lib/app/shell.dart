import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../localization/generated/app_localizations.dart';
import 'providers.dart';

class Frame extends ConsumerWidget{
  const Frame({super.key,required this.child});
  final Widget child;
  @override Widget build(BuildContext c,WidgetRef ref){
    final l=AppLocalizations.of(c);
    return Scaffold(appBar:AppBar(title:const Text('KASHMIR',style:TextStyle(fontFamily:'Cormorant',letterSpacing:3)),actions:[
      PopupMenuButton<String>(tooltip:ref.watch(language).toUpperCase(),onSelected:(v){ref.read(language.notifier).state=v;ref.read(preferences).setString('locale',v);},itemBuilder:(_)=>['uz','ru','en'].map((s)=>PopupMenuItem(value:s,child:Text(s.toUpperCase()))).toList(),child:Padding(padding:const EdgeInsets.all(10),child:Text(ref.watch(language).toUpperCase()))),
      IconButton(tooltip:l.theme,icon:Icon(ref.watch(dark)?Icons.light_mode_outlined:Icons.dark_mode_outlined),onPressed:(){final v=!ref.read(dark);ref.read(dark.notifier).state=v;ref.read(preferences).setBool('dark',v);}),
      PopupMenuButton<String>(tooltip:l.menu,onSelected:(p){if(p=='salon'){launchUrl(Uri.parse('$website/admin/login'),mode:LaunchMode.externalApplication);}else if(p=='/'){c.go('/');}else{c.push(p);}},itemBuilder:(_)=>{'/':l.home,'/collections':l.curtains,'/interiors':l.interiors,'/blinds':l.blinds,'/gallery':l.gallery,'/favorites':l.saved,'/showroom':l.showroom,'/contact':l.contact,'salon':l.salon}.entries.map((e)=>PopupMenuItem(value:e.key,child:Text(e.value))).toList(),icon:const Icon(Icons.menu)),
    ]),body:SafeArea(top:false,child:child));
  }
}