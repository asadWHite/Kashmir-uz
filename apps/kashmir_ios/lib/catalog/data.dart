import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'domain.dart';

class PublicCatalog implements Catalog {
  PublicCatalog(this.http,this.store);
  final Dio http;
  final SharedPreferences store;
  final Map<String, Future<Feed>> _pending={};
  @override
  Future<Feed> read(String section,String locale) {
    final key='v1/${http.options.baseUrl}/$locale/$section';
    return _pending.putIfAbsent(key,()=>_read(key,section,locale).whenComplete((){_pending.remove(key);}));
  }
  Feed _parse(Object? body,String locale,{bool cached=false}) {
    if(body is! Map || body['version']!=1 || body['locale']!=locale || body['items'] is! List){throw const FormatException('Public response');}
    return Feed((body['items'] as List).map((v)=>Record(Map<String,Object?>.from(v as Map))).toList(),cached:cached);
  }
  @override
  Future<void> inquire(String name,String phone,String message) async {
    final r=await http.post<Object?>('/api/contact',data:{'name':name,'phone':phone,'message':message});
    if(r.data is! Map || (r.data as Map)['ok']!=true){throw const FormatException('Unconfirmed');}
  }
  Future<Feed> _read(String key,String section,String locale) async {
    try {
      final r=await http.get<Object?>('/api/mobile/v1/$section',queryParameters:{'locale':locale});
      final fresh=_parse(r.data,locale);
      final entry=jsonEncode({'time':DateTime.now().millisecondsSinceEpoch,'body':r.data});
      if(entry.length<=240000){await store.setString(key,entry);}
      final keys=store.getKeys().where((s)=>s.startsWith('v1/')).toList();
      if(keys.length>64){
        int time(String k){try{return (jsonDecode(store.getString(k)!) as Map)['time'] as int;}catch(_){return 0;}}
        keys.sort((a,b)=>time(a).compareTo(time(b)));
        for(final old in keys.take(keys.length-64)){await store.remove(old);}
      }
      return fresh;
    }on DioException catch(e){
      final status=e.response?.statusCode;
      if(status==404){await store.remove(key);throw const Unavailable();}
      if(status!=null && status<500){rethrow;}
      final raw=store.getString(key);
      if(raw==null){rethrow;}
      final entry=jsonDecode(raw) as Map;
      if(DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(entry['time'] as int)).inDays>=14){rethrow;}
      return _parse(entry['body'],locale,cached:true);
    }
  }
}
