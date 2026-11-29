import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
void main(){
  test('domain and presentation stay independent of transport and storage',(){
    final domain=File('lib/catalog/domain.dart').readAsStringSync();
    expect(domain, isNot(contains('package:')));
    for(final f in Directory('lib/presentation').listSync(recursive:true).whereType<File>()){
      final code=f.readAsStringSync();
      expect(code,isNot(matches(RegExp('package:dio|catalog/data.dart|package:shared_preferences'))),reason:f.path);
    }
  });
}