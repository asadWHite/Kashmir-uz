import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'shell.dart';
import '../localization/generated/app_localizations.dart';
import '../presentation/pages.dart';
import 'providers.dart';

final routing=Provider<GoRouter>((ref){
  final router=GoRouter(restorationScopeId:'routes',routes:[
    GoRoute(path:'/',builder:(_,s)=>const HomePage()),
    for(final section in ['collections','interiors','blinds','gallery','favorites'])
      GoRoute(path:'/$section',builder:(_,s)=>CataloguePage(key:ValueKey(section),section:section)),
    for(final section in ['curtains','interiors'])
      GoRoute(path:'/$section/:slug',builder:(_,s)=>DetailPage(section:section,slug:s.pathParameters['slug']!)),
    GoRoute(path:'/showroom',builder:(_,s)=>const ShowroomPage()),
    GoRoute(path:'/contact',builder:(_,s)=>const ContactPage()),
  ],errorBuilder:(c,s)=>Frame(child:Center(child:TextButton(onPressed:()=>c.go('/'),child:Text(AppLocalizations.of(c).home)))));
  ref.onDispose(router.dispose);return router;
});
class KashmirApp extends ConsumerWidget{
  const KashmirApp({super.key});
  @override Widget build(BuildContext context,WidgetRef ref){
    final night=ref.watch(dark);
    final bg=Color(night?0xff1e2023:0xfff5f0eb),ink=Color(night?0xfff5f0eb:0xff1e2023);
    final scheme=ColorScheme.fromSeed(seedColor:ink,brightness:night?Brightness.dark:Brightness.light).copyWith(primary:ink,onSurface:ink,surface:bg);
    return MaterialApp.router(title:'Kashmir Decor',debugShowCheckedModeBanner:false,restorationScopeId:'kashmir',
      theme:ThemeData(colorScheme:scheme,fontFamily:'Inter',scaffoldBackgroundColor:bg,appBarTheme:AppBarTheme(backgroundColor:bg,foregroundColor:ink)),
      locale:Locale(ref.watch(language)),localizationsDelegates:AppLocalizations.localizationsDelegates,supportedLocales:AppLocalizations.supportedLocales,routerConfig:ref.watch(routing));
  }
}
