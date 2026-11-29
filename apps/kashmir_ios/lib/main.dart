import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'app/app.dart';
import 'app/providers.dart';
import 'catalog/data.dart';
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs=await SharedPreferences.getInstance();
  const base=String.fromEnvironment('API_BASE_URL',defaultValue:website);
  final origin=Uri.parse(base);
  if(origin.scheme!='https'||origin.host.isEmpty||origin.userInfo.isNotEmpty||origin.hasQuery||origin.hasFragment||origin.path.isNotEmpty){throw const FormatException('HTTPS API origin required');}
  final dio=Dio(BaseOptions(baseUrl:base,connectTimeout:const Duration(seconds:6),receiveTimeout:const Duration(seconds:12),sendTimeout:const Duration(seconds:8)));
  runApp(ProviderScope(overrides:[preferences.overrideWithValue(prefs),catalog.overrideWithValue(PublicCatalog(dio,prefs))],child:const KashmirApp()));
}
