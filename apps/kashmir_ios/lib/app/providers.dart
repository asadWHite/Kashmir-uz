import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../catalog/domain.dart';
final catalog=Provider<Catalog>((_)=>throw StateError('Missing catalog'));
final preferences=Provider<SharedPreferences>((_)=>throw StateError('Missing preferences'));
final language=StateProvider<String>((ref)=>ref.read(preferences).getString('locale')??'ru');
final dark=StateProvider<bool>((ref)=>ref.read(preferences).getBool('dark')??false);
final favorites=StateProvider<Set<String>>((ref)=>ref.read(preferences).getStringList('saved')?.toSet()??{});
final content=FutureProvider.autoDispose.family<Feed,String>((ref,section)=>ref.watch(catalog).read(section,ref.watch(language)));
const website='https://kashmirdecor.uz';
String? mediaUrl(String raw){
  if(raw.isEmpty) return null;
  final u=Uri.tryParse(raw);
  if(u==null || u.userInfo.isNotEmpty || raw.startsWith('//'))return null;
  final resolved=Uri.parse(website).resolveUri(u);
  return resolved.scheme=='https' && resolved.host.isNotEmpty ? resolved.toString():null;
}
